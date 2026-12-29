/* CHECK A FILE OF RDDS
   No page code in here: a file or pasted rows in, plain answers out.
   Every RDD comes from calc.js. The file is read in the browser, never sent and never stored.

   Check.read(file)            reads .csv, .txt, .xlsx or .xlsm and finds the columns
   Check.readText(text)        the same for rows pasted from a spreadsheet
   Check.run(table, mapping)   compares each row's RDD with the calculator's
   Check.toCSV(result)         the original rows with the answers added */
const Check = (() => {
    const LIMITS = { fileBytes: 20 * 1048576, unpackedBytes: 100 * 1048576, rows: 5000, columns: 200, sheets: 30 };
    const SAVE_AS = 'Save it as .xlsx or .csv and try again.';
    const DAMAGED = `This file can't be read. Open it in Excel. ${SAVE_AS}`;

    const count = n => n.toLocaleString('en-US');
    const many = (n, one, more = `${one}s`) => `${count(n)} ${n === 1 ? one : more}`;
    const trimmed = value => String(value ?? '').trim();
    const listed = names => names.join(names.length === 2 ? ' and ' : ', ');

    // Stops reading with a message for the person
    const stop = message => { throw Object.assign(new Error(message), { plain: true }); };
    const failed = error => ({ ok: false, message: error.plain ? error.message : DAMAGED });

    // Hands the page back to the browser for a moment, so a big file doesn't freeze it
    const breathe = () => new Promise(resolve => setTimeout(resolve, 0));
    const SLICE = 25;       // milliseconds of work between two of those


    /* ---------- Text files ---------- */

    // Excel saves text as UTF-8, UTF-16 or Windows-1252, and only sometimes marks which
    function decode(bytes) {
        const read = (name, fatal) => new TextDecoder(name, { fatal }).decode(bytes);
        const utf16 = unmarkedUTF16(bytes);
        if ((bytes[0] === 0xFF && bytes[1] === 0xFE) || utf16 === 'le') return read('utf-16le', false);
        if ((bytes[0] === 0xFE && bytes[1] === 0xFF) || utf16 === 'be') return read('utf-16be', false);
        try { return read('utf-8', true); } catch { return read('windows-1252', false); }
    }

    // Plain letters in UTF-16 have a zero in every other byte
    function unmarkedUTF16(bytes) {
        const size = Math.min(bytes.length, 1000);
        const zeros = [0, 0];
        for (let i = 0; i < size; i++) if (!bytes[i]) zeros[i % 2]++;
        if (zeros[1] > size * 0.3 && zeros[0] < size * 0.05) return 'le';
        if (zeros[0] > size * 0.3 && zeros[1] < size * 0.05) return 'be';
        return null;
    }

    /* Splits text into rows. `line` counts the way Excel numbers its rows: blank lines count,
       and a line break inside quotes doesn't start a new row. Blank rows are left out. */
    function splitRows(text, mark, most) {
        const rows = [];
        const size = text.length;
        let at = 0, line = 0, leftOut = 0, strays = 0, wide = false;
        while (at < size) {
            const cells = [];
            let filled = false;
            line++;
            for (;;) {
                let cell = '';
                if (text[at] === '"' && strays < 20) {
                    const start = at++;
                    let from = at;
                    for (;;) {
                        const end = text.indexOf('"', at);
                        if (end < 0) { cell = null; break; }
                        if (text[end + 1] === '"') { cell += text.slice(from, end + 1); at = from = end + 2; continue; }
                        cell += text.slice(from, end);
                        at = end + 1;
                        // Ran on into another row's quote: letters come right after it
                        if (cell.includes('\n') && at < size && text[at] !== mark && /\S/.test(text[at])) cell = null;
                        break;
                    }
                    // A quote that is never closed is just a character, not the start of a cell
                    if (cell === null) { cell = '"'; at = start + 1; strays++; }
                }
                const from = at;
                while (at < size && text[at] !== mark && text[at] !== '\n' && text[at] !== '\r') at++;
                cell += text.slice(from, at);
                if (!filled && cell.trim()) filled = true;
                if (cells.length < LIMITS.columns) cells.push(cell); else if (cell.trim()) wide = true;
                if (text[at] !== mark || at >= size) break;
                at++;
            }
            if (text[at] === '\r' && text[at + 1] === '\n') at++;
            at++;
            if (!filled) continue;
            if (rows.length < most) rows.push({ line, cells });
            else if (most < 100) break;
            else leftOut++;
        }
        return { rows, leftOut, wide };
    }

    // The mark between cells is the one that splits the first rows into the most, and the most even, columns
    function findMark(text) {
        let best = { mark: ',', score: 0 };
        for (const mark of ['\t', ',', ';', '|']) {
            const widths = splitRows(text, mark, 30).rows.map(row => row.cells.length);
            const width = middle(widths) || 0;
            const even = widths.filter(w => w === width).length / (widths.length || 1);
            const score = width > 1 ? width * even * even : 0;
            if (score > best.score) best = { mark, score };
        }
        return best.mark;
    }

    function readPlain(text, name) {
        text = text.replace(/^\uFEFF/, '');
        if (/[\x00-\x08\x0E-\x1A]/.test(text.slice(0, 100000))) stop(`This isn't a spreadsheet. Choose an .xlsx or .csv file.`);
        if (/^\s*<(!doctype|html|head|body|table|meta|style|div|\?xml)/i.test(text.slice(0, 1000))) {
            stop(`This is a web page or XML file with a spreadsheet's name. Open it in Excel. ${SAVE_AS}`);
        }
        const told = /^sep=(.)\r?\n/i.exec(text.slice(0, 10));     // Excel's own way to say which mark is used
        const body = told ? text.slice(told[0].length) : text;
        const mark = told ? told[1] : findMark(body.slice(0, 200000));
        return finish({ kind: 'text', name, ...splitRows(body, mark, LIMITS.rows + 50) });
    }


    /* ---------- Excel files: the zip ---------- */

    function openZip(bytes) {
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const big = at => Number(view.getBigUint64(at, true));
        let end = bytes.length - 22;
        const last = Math.max(0, end - 65535);
        while (end >= last && view.getUint32(end, true) !== 0x06054b50) end--;
        if (end < last) stop(`This Excel file is damaged or only part of it was saved. ${SAVE_AS}`);

        let entries = view.getUint16(end + 10, true);
        let at = view.getUint32(end + 16, true);
        // Some programs write the larger zip format even for small files
        if ((entries === 0xFFFF || at === 0xFFFFFFFF) && view.getUint32(end - 20, true) === 0x07064b50) {
            const wide = big(end - 12);
            entries = big(wide + 32);
            at = big(wide + 48);
        }
        if (entries > 20000) stop(DAMAGED);

        const files = new Map();
        for (let i = 0; i < entries; i++) {
            if (view.getUint32(at, true) !== 0x02014b50) stop(DAMAGED);
            const nameSize = view.getUint16(at + 28, true);
            const extraSize = view.getUint16(at + 30, true);
            const file = {
                locked: Boolean(view.getUint16(at + 8, true) & 1),
                method: view.getUint16(at + 10, true),
                sum: view.getUint32(at + 16, true),
                packed: view.getUint32(at + 20, true),
                size: view.getUint32(at + 24, true),
                start: view.getUint32(at + 42, true)
            };
            const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameSize));
            const extraEnd = at + 46 + nameSize + extraSize;
            for (let extra = at + 46 + nameSize; extra + 4 <= extraEnd; extra += 4 + view.getUint16(extra + 2, true)) {
                if (view.getUint16(extra, true) !== 1) continue;
                let from = extra + 4;
                if (file.size === 0xFFFFFFFF) { file.size = big(from); from += 8; }
                if (file.packed === 0xFFFFFFFF) { file.packed = big(from); from += 8; }
                if (file.start === 0xFFFFFFFF) file.start = big(from);
            }
            files.set(name.replaceAll('\\', '/').replace(/^\//, '').toLowerCase(), file);
            at = extraEnd + view.getUint16(at + 32, true);
        }
        return { bytes, view, files, left: LIMITS.unpackedBytes };
    }

    const has = (zip, start) => [...zip.files.keys()].some(name => name.startsWith(start));

    const canReadExcel = () => {
        try { return Boolean(new DecompressionStream('deflate-raw')); } catch { return false; }
    };

    // The zip format's checksum (CRC-32), so that a damaged file can't quietly change a date or a weight
    const CRC = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xEDB88320 : n >>> 1; return n; });
    function checksum(sum, bytes) {
        for (let i = 0; i < bytes.length; i++) sum = CRC[(sum ^ bytes[i]) & 255] ^ (sum >>> 8);
        return sum;
    }

    /* One file out of the zip, as text. `peek`: only about this many bytes, for a first look.
       Counts what really comes out, whatever size the zip claims. */
    async function unpack(zip, path, peek) {
        const file = zip.files.get(path.toLowerCase());
        if (!file) stop(DAMAGED);
        if (file.locked) stop('This file needs a password. Save a copy without the password and try again.');
        const from = file.start + 30 + zip.view.getUint16(file.start + 26, true) + zip.view.getUint16(file.start + 28, true);
        const packed = zip.bytes.subarray(from, from + file.packed);
        if (file.method !== 0 && file.method !== 8) stop(DAMAGED);

        const source = new Blob([packed]).stream();
        const reader = (file.method ? source.pipeThrough(new DecompressionStream('deflate-raw')) : source).getReader();
        const most = Math.min(peek || Infinity, zip.left);
        const parts = [];
        let size = 0, sum = -1;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            parts.push(value);
            size += value.length;
            if (!peek) sum = checksum(sum, value);
            if (size <= most) continue;
            reader.cancel().catch(() => {});
            if (peek) break;
            stop('This file is too big once unpacked. Copy just the rows you need into a new file and try again.');
        }
        if (!peek && (size !== file.size || (~sum >>> 0) !== file.sum)) stop(DAMAGED);
        zip.left -= size;
        const all = new Uint8Array(size);
        parts.reduce((at, part) => { all.set(part, at); return at + part.length; }, 0);
        const utf16 = all[0] === 0xFF && all[1] === 0xFE ? 'utf-16le' : all[0] === 0xFE && all[1] === 0xFF ? 'utf-16be' : 'utf-8';
        return new TextDecoder(utf16).decode(all);
    }


    /* ---------- Excel files: the XML ---------- */

    const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    const plainText = text => !text.includes('&') ? text : text.replace(/&(#x?[0-9a-f]{1,6}|[a-z]{2,4});/gi, (whole, code) => {
        if (code[0] !== '#') return ENTITIES[code] ?? whole;
        const point = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
        return point > 0 && point <= 0x10FFFF ? String.fromCodePoint(point) : '';
    });
    // Excel writes some characters as _x000D_
    const cellText = text => !text.includes('_x') ? text : text.replace(/_x([0-9a-f]{4})_/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));

    // r="A1" t='s' as { r: 'A1', t: 's' }. The id in r:id is kept as ':id', whatever comes before the colon.
    function attributes(text) {
        const list = {};
        let at = 0;
        for (;;) {
            const equals = text.indexOf('=', at);
            if (equals < 0) return list;
            const name = text.slice(at, equals).trim();
            let open = equals + 1;
            while (text[open] === ' ' || text[open] === '\n' || text[open] === '\r' || text[open] === '\t') open++;
            const close = text.indexOf(text[open], open + 1);
            if (close < 0) return list;
            const colon = name.indexOf(':');
            list[colon < 0 ? name : name.slice(colon)] = plainText(text.slice(open + 1, close));
            at = close + 1;
        }
    }

    /* Goes through XML tag by tag and tells `on` what it passes. No document is built, so nothing in
       the file can load or run. Prefixes such as x:row are dropped. on.done() can end it early. */
    async function walk(xml, on) {
        const size = xml.length;
        let at = 0, tags = 0, pause = performance.now() + SLICE;
        while (at < size) {
            if (++tags % 2000 === 0 && performance.now() > pause) { await breathe(); pause = performance.now() + SLICE; }
            const open = xml.indexOf('<', at);
            if (open !== at) on.text?.(plainText(xml.slice(at, open < 0 ? size : open)));
            if (open < 0) return;
            const next = xml[open + 1];
            if (next === '?' || next === '!') {
                const [start, finish] = next === '?' ? ['<?', '?>'] : xml.startsWith('<!--', open) ? ['<!--', '-->'] : ['<![CDATA[', ']]>'];
                if (!xml.startsWith(start, open)) stop(DAMAGED);        // Excel never writes a DOCTYPE
                const close = xml.indexOf(finish, open + start.length);
                if (close < 0) return;
                if (finish === ']]>') on.text?.(xml.slice(open + start.length, close));
                at = close + finish.length;
                continue;
            }
            let end = open + 1, quote = 0, nameEnd = 0;
            for (; end < size; end++) {
                const c = xml.charCodeAt(end);
                if (quote) { if (c === quote) quote = 0; }
                else if (c === 34 || c === 39) quote = c;
                else if (c === 62) break;
                else if (!nameEnd && c <= 32) nameEnd = end;
            }
            if (end >= size) return;        // cut off here, which is normal for a first look
            const closing = next === '/';
            const alone = !closing && xml[end - 1] === '/';
            const stopAt = nameEnd || (alone ? end - 1 : end);
            const full = xml.slice(open + (closing ? 2 : 1), stopAt);
            const name = full.slice(full.indexOf(':') + 1);
            at = end + 1;
            if (!closing) on.open?.(name, nameEnd ? xml.slice(nameEnd, alone ? end - 1 : end) : '');
            if (closing || alone) on.close?.(name);
            if (on.done?.()) return;
        }
    }

    // xl/workbook.xml + worksheets/sheet1.xml = xl/worksheets/sheet1.xml
    function join(base, target) {
        const path = target[0] === '/' ? [] : base.split('/').slice(0, -1);
        target.split('/').forEach(part => { if (part === '..') path.pop(); else if (part && part !== '.') path.push(part); });
        return path.join('/');
    }

    async function links(zip, path) {
        const at = path.lastIndexOf('/') + 1;
        const from = `${path.slice(0, at)}_rels/${path.slice(at)}.rels`;
        const list = [];
        if (zip.files.has(from.toLowerCase())) await walk(await unpack(zip, from), {
            open(name, text) {
                if (name !== 'Relationship') return;
                const a = attributes(text);
                if (a.TargetMode !== 'External' && a.Target) list.push({ id: a.Id, type: String(a.Type).split('/').pop(), path: join(path, a.Target) });
            }
        });
        return list;
    }

    // Is this number format a date? Times alone and lengths of time aren't.
    const DATE_FORMATS = id => (id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 31) || id === 36 || (id >= 50 && id <= 58);
    function isDateFormat(code) {
        const bare = code.split(';')[0].replace(/"[^"]*"|\[[^\]]*\]|[\\_*]./g, '').toLowerCase();
        if (/general/.test(bare)) return false;
        return /[yd]/.test(bare) || /mmm/.test(bare) || (/m/.test(bare) && !/[hs:]/.test(bare));
    }

    async function openBook(zip) {
        const main = (await links(zip, '')).find(link => link.type === 'officeDocument')?.path || 'xl/workbook.xml';
        if (/\.bin$/i.test(main) || has(zip, 'xl/workbook.bin')) stop(`This is an .xlsb file, which this page can't read. ${SAVE_AS}`);
        if (has(zip, 'word/')) stop('This is a Word document. Choose an .xlsx or .csv file.');
        if (has(zip, 'ppt/')) stop('This is a PowerPoint file. Choose an .xlsx or .csv file.');
        if (has(zip, 'index/') || zip.files.has('content.xml')) stop(`This spreadsheet isn't in Excel's format. ${SAVE_AS}`);
        if (!zip.files.has(main.toLowerCase())) stop(`This isn't an Excel file. ${SAVE_AS}`);

        const book = { zip, date1904: false, sheets: [], strings: [], dates: [] };
        const parts = await links(zip, main);
        await walk(await unpack(zip, main), {
            open(name, text) {
                if (name === 'workbookPr') book.date1904 = /^(1|true|on)$/i.test(attributes(text).date1904);
                if (name !== 'sheet') return;
                const a = attributes(text);
                const part = parts.find(link => link.id === a[':id']);
                if (part?.type === 'worksheet') book.sheets.push({ name: a.name || `Sheet ${book.sheets.length + 1}`, hidden: /hidden/i.test(a.state), path: part.path });
            }
        });
        if (!book.sheets.length) stop('There are no sheets with rows in this file.');

        const styles = parts.find(link => link.type === 'styles');
        const codes = {};
        let inCells = false;
        if (styles) await walk(await unpack(zip, styles.path), {
            open(name, text) {
                if (name === 'cellXfs') inCells = true;
                if (name === 'numFmt') { const a = attributes(text); codes[a.numFmtId] = a.formatCode || ''; }
                if (name === 'xf' && inCells) {
                    const id = Number(attributes(text).numFmtId) || 0;
                    book.dates.push(id in codes ? isDateFormat(codes[id]) : DATE_FORMATS(id));
                }
            },
            close(name) { if (name === 'cellXfs') inCells = false; }
        });

        const strings = parts.find(link => link.type === 'sharedStrings');
        let text = '', taking = false, spoken = false;
        if (strings) await walk(await unpack(zip, strings.path), {
            open(name) { if (name === 'si') text = ''; else if (name === 't') taking = !spoken; else if (name === 'rPh') spoken = true; },
            text(part) { if (taking) text += part; },
            close(name) { if (name === 't') taking = false; else if (name === 'rPh') spoken = false; else if (name === 'si') book.strings.push(cellText(text)); }
        });
        return book;
    }

    /* Excel counts days: 1 is January 1, 1900. It also counts a February 29, 1900 that never was,
       so days before that are one off. Some Mac files count from January 1, 1904 instead. */
    function serialText(serial, date1904) {
        const seconds = Math.round(serial * 86400);
        const day = Math.floor(seconds / 86400);
        const time = seconds - day * 86400;
        const pad = n => String(n).padStart(2, '0');
        const clock = `${pad(Math.floor(time / 3600))}:${pad(Math.floor(time / 60) % 60)}`;
        if (serial < 0 || day > 2958465) return null;
        if (!day && !date1904) return time ? clock : '01/00/1900';
        if (day === 60 && !date1904) return '02/29/1900';
        const date = new Date(Date.UTC(date1904 ? 1904 : 1899, date1904 ? 0 : 11, (date1904 ? 1 : day < 60 ? 31 : 30) + day));
        return `${pad(date.getUTCMonth() + 1)}/${pad(date.getUTCDate())}/${date.getUTCFullYear()}${time ? ` ${clock}` : ''}`;
    }

    // "AB12" is column 27, counting from 0
    function columnOf(ref) {
        let n = 0;
        for (let i = 0; i < ref.length; i++) {
            const c = ref.charCodeAt(i) & 0xDF;
            if (c < 65 || c > 90) break;
            n = n * 26 + c - 64;
        }
        return n - 1;
    }
    const letterOf = column => (column >= 26 ? letterOf(Math.floor(column / 26) - 1) : '') + String.fromCharCode(65 + column % 26);

    // `most`: stop storing after this many rows. The rest are only counted, or skipped when `first` is set.
    async function readSheet(xml, book, most, first) {
        const rows = [], merges = [];
        let row = null, line = 0, column = -1, kind = '', style = 0, value = '', formula = false;
        let taking = false, spoken = false, inRow = false, hidden = false, filled = false;
        let leftOut = 0, hiddenRows = 0, unsaved = 0, wide = false;

        function store() {
            const typed = value.trim();
            if (!typed) { if (formula && kind !== 'str') unsaved++; return; }
            let text = value;
            if (kind === 's') text = book.strings[Number(typed)] ?? '';
            else if (kind === 'b') text = typed === '1' || typed === 'true' ? 'TRUE' : 'FALSE';
            else if (kind === 'd') { const date = Calc.parseDate(typed); text = date ? Calc.toUS(date) : typed; }
            else if (kind === 'n') {
                const number = Number(typed);
                text = Number.isFinite(number) ? (book.dates[style] && serialText(number, book.date1904)) || String(Number(number.toPrecision(15))) : typed;
            } else if (kind !== 'e') text = cellText(value);
            if (!text.trim()) return;
            filled = true;
            if (column >= LIMITS.columns) { wide = true; return; }
            if (!row) return;
            while (row.length < column) row.push('');
            row[column] = text;
        }

        await walk(xml, {
            open(name, text) {
                if (name === 'c') {
                    const a = text ? attributes(text) : {};
                    const at = a.r ? columnOf(a.r) : -1;
                    column = at >= 0 ? at : column + 1;
                    kind = a.t || 'n';
                    style = Number(a.s) || 0;
                    value = '';
                    formula = false;
                } else if (name === 'v' || name === 't') taking = inRow && !spoken;
                else if (name === 'f') formula = true;
                else if (name === 'rPh') spoken = true;
                else if (name === 'row') {
                    const a = attributes(text);
                    const at = Number(a.r);
                    line = at > line && at <= 1048576 ? at : line + 1;
                    hidden = /^(1|true)$/.test(a.hidden);
                    row = rows.length < most ? [] : null;
                    column = -1;
                    inRow = true;
                    filled = false;
                } else if (name === 'mergeCell' && merges.length < 2000) {
                    const [from, to] = String(attributes(text).ref).split(':');
                    if (to) merges.push({ left: columnOf(from), right: Math.min(columnOf(to), LIMITS.columns - 1), top: Number(from.replace(/\D/g, '')), bottom: Number(to.replace(/\D/g, '')) });
                }
            },
            text(part) { if (taking) value += part; },
            close(name) {
                if (name === 'v' || name === 't') taking = false;
                else if (name === 'rPh') spoken = false;
                else if (name === 'c') store();
                else if (name === 'row') {
                    inRow = false;
                    if (!filled) return;
                    if (hidden) hiddenRows++;
                    if (row) rows.push({ line, cells: row }); else leftOut++;
                }
            },
            done: () => first && rows.length >= most
        });
        return { rows, merges, leftOut, hiddenRows, unsaved, wide };
    }

    async function readExcel(bytes, name, wanted) {
        const zip = openZip(bytes);
        if (!canReadExcel()) stop('This browser is too old to open Excel files. Save the file as .csv and try again, or use a current Chrome, Edge, Firefox or Safari.');
        const book = await openBook(zip);

        // With several sheets, take a first look at each and choose the one that has the columns
        const sheets = book.sheets.slice(0, LIMITS.sheets);
        let best = sheets.find(sheet => sheet.name === wanted);
        for (const sheet of book.sheets.length > 1 ? sheets : []) {
            const look = await readSheet(await unpack(zip, sheet.path, 300000), book, 60, true);
            const found = findColumns(look);
            sheet.found = found.mapping.headings === null ? 0 : NEEDED.filter(role => found.mapping[role] !== null).length;
            sheet.score = sheet.found * 10 + (look.rows.length > 1 ? 2 : look.rows.length) - (sheet.hidden ? 5 : 0);
        }
        best = best || sheets.reduce((a, b) => (b.score > a.score ? b : a));

        const sheet = await readSheet(await unpack(zip, best.path), book, LIMITS.rows + 50);
        return finish({
            kind: 'excel', name, ...sheet, date1904: book.date1904, sheet: best.name,
            sheets: book.sheets.map(s => ({ name: s.name, hidden: s.hidden, chosen: s === best, hasColumns: s === best || s.found >= 3 }))
        });
    }


    /* ---------- Reading dates, numbers and Alaska ---------- */

    const LONGEST = 80;     // no date, number or Alaska answer is longer than this
    const ERROR_CELL = /^#(N\/A|REF!|VALUE!|DIV\/0!|NAME\?|NULL!|NUM!|SPILL!|CALC!|#+)/i;
    const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
    const NO_YEAR = new RegExp(`^(\\d{1,2}[/-]\\d{1,2}[/-]?|\\d{1,2}[\\s-]?${MONTH}|${MONTH}\\.?[\\s-]?\\d{1,2}(st|nd|rd|th)?)$`, 'i');

    // "7/15/2026 8:00 AM - 7/21/2026": a second date after the time, so it isn't one day
    const TWO_DATES = new RegExp(`:\\d\\d.*(\\d/\\d|\\d-\\d{1,2}-\\d|\\d[\\s-]?${MONTH}|${MONTH}\\.?\\s*\\d)`, 'i');
    const TWO_NUMBERS = /^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})\b/;       // 07/08/2026: which one is the month?

    /* Calc.parseDate does the reading. Before that: 15JUL26, Jul-15-2026, a leading zero that Excel
       dropped (7152026), and dates that lost their format and show as Excel's day count (46218). */
    function readDate(value, date1904) {
        const text = trimmed(value);
        if (!text) return { text, why: 'empty' };
        if (ERROR_CELL.test(text)) return { text, why: 'error' };
        if (text.length > LONGEST || TWO_DATES.test(text)) return { text, why: 'bad' };
        let date = Calc.parseDate(text.replace(/^(\d{1,2})([a-z]{3,9})(\d{2,4})\b/i, '$1 $2 $3').replace(/^([a-z]{3,9})-(\d{1,2})-(\d{4})/i, '$1 $2 $3'));
        if (!date && /^\d{5}(\d\d)?$/.test(text)) date = Calc.parseDate(`0${text}`);
        if (!date && /^4\d{4}(\.\d+)?$/.test(text)) date = Calc.parseDate(serialText(Number(text), date1904));
        if (date) return { text, date };
        if (NO_YEAR.test(text)) return { text, why: 'year' };
        return { text, why: partsOf(text)?.dayFirst ? 'order' : 'bad' };
    }

    // For dates written as two numbers and a year: can only one of the two be the month?
    function partsOf(text) {
        const [, first, , second, year] = TWO_NUMBERS.exec(text) || [];
        if (!year || !(first >= 1 && second >= 1 && first <= 31 && second <= 31)) return null;
        return { dayFirst: first > 12 && second <= 12, monthFirst: second > 12 && first <= 12, swapped: first <= 12 && second <= 12 && first !== second ? `${second}/${first}/${year}` : '' };
    }

    // 6,000 lbs, 6000# and 1200 miles. `role`: miles in the weight column, or pounds in the mileage column, aren't read.
    const WRONG_UNIT = { weight: /mi(les?)?\.?$/i, miles: /(lbs?|pounds?)\.?$|#$/i };
    const readNumber = (value, role) => {
        const text = trimmed(value);
        return text.length > LONGEST || WRONG_UNIT[role]?.test(text) ? NaN : Calc.parseNumber(text.replace(/\s*#$/, ''));
    };

    // The places the page names under its two Alaska choices
    const STATE = '(a[lrz]|c[aot]|d[ce]|fl|ga|hi|i[adln]|k[sy]|la|m[adeinost]|n[cdehjmvy]|o[hr]|pa|ri|s[cd]|t[nx]|ut|v[at]|w[aivy])';      // not OK, which can mean yes
    const ELSEWHERE = new RegExp(`^(${STATE}|[a-z .']+,\\s*(${STATE}|ok)(\\s+\\d{5}(-\\d{4})?)?)$`);       // tx, or juneau, wi
    const PLACES = { standard: /\b(anchorage|fairbanks)\b/, remote: /\b(adak|kodiak|juneau|ketchikan|sitka)\b/ };

    // 'off', 'standard', 'remote', 'yes' (Alaska, but not which of the two) or null (can't tell)
    function readAlaska(value) {
        const text = trimmed(value).toLowerCase();
        if (text.length > LONGEST) return null;
        if (/^(|n|no|none|false|0|off|n\/?a|-+|conus)$/.test(text)) return 'off';
        if (/^(y|yes|true|x|1|on|ak|alaska|✓|✔)$/.test(text)) return 'yes';
        const kinds = Object.keys(TRANSIT.alaska);
        if (/^no[nt]?\b\W*(ak|alaska)$/.test(text)) return 'off';
        if (/\bno[nt]?\b/.test(text)) return null;
        if (ELSEWHERE.test(text) && !/ (to|from|via) /.test(text)) return 'off';
        const days = /^\+?\s*(\d+)(\s*days?)?$/.exec(text);
        if (days) return kinds.find(kind => TRANSIT.alaska[kind] === Number(days[1])) || null;
        const named = kinds.filter(kind => text === kind || PLACES[kind]?.test(text));
        return named.length === 1 ? named[0] : /\b(ak|alaska)\b/.test(text) ? 'yes' : null;
    }


    /* ---------- Reading the service code ---------- */

    // The transit table is for "Domestic Code 2 and D". dHHG is the market with those two.
    const COVERED = { d: 'D', 2: '2', dhhg: 'dHHG', domestic: 'Domestic', dom: 'Domestic', interstate: 'Interstate', intrastate: 'Intrastate' };
    const NOT_COVERED = { 1: 'Code 1', 3: 'Code 3', 4: 'Code 4', 5: 'Code 5', 6: 'Code 6', 7: 'Code 7', 8: 'Code 8', j: 'Code J', t: 'Code T',
        ihhg: 'iHHG', iub: 'iUB', ub: 'UB', nts: 'NTS', international: 'International', intl: 'International', int: 'International' };
    // Other ways to write them
    const SAME_AS = [[/\bi[\s-]+(?=(hhgs?|ub)\b)/g, 'i'], [/\b(unaccompanied( air)? )?baggage\b/g, 'ub'], [/\bnon[\s-]*temp(orary)? storage\b/g, 'nts'], [/\bc\.o\.s\b/g, 'cos']];
    // Words that may stand around a code without changing it
    const AROUND = / (code|cos|of|service|svc|shipments?|market|dp3|dps|and|or|hhgs?|household|goods) /g;
    const AROUND_COVERED = / (conus|us|alaska|door|to|containers?|containerized|motor|van|truck|linehaul|personal|property) /g;
    const AROUND_OTHER = / (ocean|air|amc|mac|door|to|container|overseas) /g;
    const CODE_FIRST = /^((code|cos)\W*)?([134-8jt]|ihhg|iub|ub|nts)\s*([-–—:=]\s*|\s\()[a-z]/;        // 4 - Anything at all

    /* { kind, name }. `kind`: 'covered', 'other' (a code this calculator isn't for), 'none' (empty, or only HHG, which is
       both domestic and international) or 'unknown'. `bare`: just a digit or letter, which could mean something else. */
    function readCode(value) {
        const text = trimmed(trimmed(value).normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u2060]/g, '').replace(/[_|\\+]/g, ' '));
        if (/^[-–—]*$/.test(text)) return { kind: 'none', name: '' };
        const unknown = { kind: 'unknown', name: '' };
        if (text.length > LONGEST || /^-\s*\d|[^a-z0-9\s.,:;=()[\]/&#'"–—-]/.test(text)) return unknown;
        const plain = SAME_AS.reduce((so, [pattern, word]) => so.replace(pattern, word), text).replace(/\b0?(\d)(\.0+)?(?![\w.]|,\d)/g, '$1').replace(/\b(code|cos)(?=[1-8djt]\b)/g, '$1 ').replace(/'/g, '');
        // Two spaces, so that each word can be taken out with the ones around it
        const left = pattern => ` ${plain.replace(/[^a-z0-9.]+|\.(?!\d)/g, '  ').trim()} `.replace(AROUND, ' ').replace(pattern, ' ').split(/\s+/).filter(Boolean);
        const covered = left(AROUND_COVERED), other = left(AROUND_OTHER);
        const bare = /^((service|svc|shipment|market)\W+)?\w$/.test(plain);
        if (!covered.length && /hhg|household/.test(plain)) return { kind: 'none', name: 'HHG' };
        if (covered.length && covered.every(word => Object.hasOwn(COVERED, word)) && new Set(covered).size === covered.length) return { kind: 'covered', name: COVERED[covered[0]], bare };
        const codes = new Set(other.filter(word => /^\w$/.test(word)));
        const isOther = other.length && other.every(word => Object.hasOwn(NOT_COVERED, word)) && codes.size < 2;
        const first = isOther ? other[0] : !other.some(word => Object.hasOwn(COVERED, word)) && CODE_FIRST.exec(plain)?.[3];
        return first ? { kind: 'other', name: NOT_COVERED[first], bare } : unknown;
    }

    // A cell in any other column that can only mean another kind of shipment. Not NTS or a bare 4, which turn up for other reasons.
    const saysOther = text => text.length < 40 && /^\s*((market\W*)?(i[\s-]?hhgs?|i[\s-]?ub|ub|(hhgs?\W+)?int('?l|ernational)|unaccompanied)|code|cos)\b/i.test(text) && readCode(text).kind === 'other';
    const OCONUS = /^\s*oconus\s*$/i;


    /* ---------- Finding the columns ---------- */

    const ROLES = {
        rdd: { label: 'RDD', type: 'date' },
        load: { label: 'pickup date', type: 'date' },
        pack: { label: 'pack date', type: 'date' },
        alaska: { label: 'Alaska column', type: 'alaska' },
        weight: { label: 'weight', ask: 'weight in pounds', type: 'number' },
        miles: { label: 'mileage', ask: 'distance in miles', type: 'number' },
        code: { label: 'service code', type: 'code' },
        name: { label: 'shipment number', type: 'text' }
    };
    const NEEDED = ['load', 'weight', 'miles', 'rdd'];

    /* Likely headings, with points. A heading is compared as " new pick up date ": lower case, single
       spaces, no punctuation. `never` rules a heading out, such as "Pickup city" or "Load #". */
    const NOT_A_DATE = / (city|state|st|zip|address|addr|agent|location|loc|county|country|status|time|no|number|num|id|notes?|comments?|remarks|name|phone|email|type|contact|met|reason|code|driver|days|hours|hrs|count|cost|charge|spread|window|base|rate|carrier|crew|weight|miles|survey|entered|created|modified|booked) /;
    const NOT_AN_AMOUNT = / (ticket|cost|rate|charge|price|date|dt|status|type|notes?|range|band|code|by|class|factor|variance|percent|pct|per|diff|difference|source|fuel|sit) /;
    const SERVICE_CODE = / (cos|c o s|codes? (of )?(service|serv|svc)|(service|serv|svc) (codes?|cd)) /;
    const HEADINGS = {
        rdd: {
            never: NOT_A_DATE,
            likely: [[/ rdds? | required (delivery|deliver|del|dlvy|dlvry) | (req|reqd|rqd|rqrd) (delivery|deliver|del|dlvy|dlvry) /, 100],
                [/ (delivery|deliver|del|dlvy|dlvry|dlv) (date|dt|by|deadline|due) | requested delivery | date delivered | due date |^ (delivery|deliver) $/, 45]]
        },
        load: {
            never: NOT_A_DATE,
            likely: [[/ (load|loading|loaded|loads|pickup|pickups|pick up|picked up|pu|p u|pudate|loaddate) /, 100], [/ (ship|shipment|shipping|uplift|move|moving) (date|dt) /, 45]]
        },
        pack: { never: NOT_A_DATE, likely: [[/ (pack|packing|packed|packs|packdate) /, 100]] },
        alaska: { never: / (agent|carrier|notes?) /, likely: [[/ (alaska|ak) /, 100]] },
        weight: { never: NOT_AN_AMOUNT, likely: [[/ (weight|weights|wt|wgt|lbs?|pounds) /, 100], [/ (reweigh|re weigh) /, 80]] },
        miles: { never: NOT_AN_AMOUNT, likely: [[/ (miles?|mileage|distance|dist|dtod|mi) /, 100]] },
        // The last two lines are for headings that can mean something else, so there the contents have to be clear (see `certain`)
        code: {
            never: / (zip|zipcode|postal|agent|scac|area|rate|status|reason|gbloc|bloc|jppso|branch|member|customer|carrier|tsp|driver|name|city|state|county|country|phone|email|notes?|comments?|remarks|date|dt|cost|charge|price|delay|denial|discount|item|invoice|pay|payment|security|access|gate|weight|miles) /,
            likely: [[SERVICE_CODE, 100], [/ (type of (service|svc)|(service|svc) type|(shipment|shpmt|shpt|shp|ship|move|hhg)( type)? (codes?|cd)) |^ (dp3 )?codes? (type )?$|^ tos $/, 100],
                [/^ ((dp3|dps|shipment|hhg) )?(market|mkt)( (type|code|segment))? $/, 70],
                [/^ ((shipment|shpmt|shpt|shp|ship|move|hhg) (type|category)|type of (shipment|move)|type|service|svc|commodity|(dom|domestic) (or )?(intl|international)) $/, 60]]
        },
        name: {
            never: / (date|dt|weight|wt|type|status|agent|name|city|state|notes?|miles|count|region|area|code|ssn|edipi|dod|social|email|phone|value|mode|report|list) /,
            likely: [[/ gbls? | government bill /, 100], [/ (bl|b l|bol|bill of lading) /, 95], [/ (shipment|shpmt|shpt|shp|scn) (no|number|num|id) /, 90],
                [/ (reg|registration) /, 85], [/^ (shipment|shipments|scn) $/, 80], [/ (order|job|file|ref|reference|load|record|case|move|booking) (no|number|num|id) | (ref|reference) $/, 70]]
        }
    };
    const LESS = [[/ (old|original|orig|previous|prior|initial|former|first) /, 15], [/ (est|estimated|estimate) /, 5], [/ (early|earliest|late|latest) /, 50], [/ (last|alternate|alt|second|2) /, 20],
        [/ gross /, 30], [/ (allowance|max|maximum|authorized|auth|allowed|limit|pro|progear|gear|spouse|tare|ub|metric|kgs?|kilos?|kilograms?|kms?|kilomet(er|re)s?|cwt|hundredweight|k|tons?|tonnes?|thousands?|hundreds?) /, 70]];
    const MORE = / (new|current|revised|updated|actual|act|confirmed|agreed|final) /;
    const ADDED = ['Calculator RDD', 'Result', 'Days off', 'Note'];     // the columns toCSV adds
    const STRONG = 55;
    const certain = points => points >= 80 ? 2 : points >= 68 ? 1 : 0;      // a service code heading: Code of Service, then Market, then Shipment type

    const simple = text => ` ${text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/['’]/g, '').replace(/#/g, ' no ').replace(/[^a-z0-9]+/g, ' ').trim()} `.replace(/ date ?time /, ' date ');

    // The best meaning for one heading: { role, points } or null
    function meaningOf(heading) {
        const text = trimmed(heading);
        if (!text || text.length > 60 || ADDED.includes(text)) return null;
        const words = simple(text);
        const lower = LESS.reduce((sum, [pattern, points]) => sum + (pattern.test(words) ? points : 0), 0);
        let best = null;
        for (const role in HEADINGS) {
            if (HEADINGS[role].never.test(words)) continue;
            const points = HEADINGS[role].likely.find(([pattern]) => pattern.test(words))?.[1];
            if (!points) continue;
            const total = points - (role === 'name' ? 0 : lower) + (MORE.test(words) ? 5 : 0);
            if (!best || total > best.points) best = { role, points: total };
        }
        return best;
    }

    const looksLikeDate = text => (/[/.-]|[a-z]/i.test(text) || /^\d{8}$/.test(text)) && Boolean(readDate(text).date || readDate(text).why === 'year');
    const FITS = {
        date: (text, table) => { const { date, why } = readDate(text, table.date1904); return Boolean(date) || why === 'year' || why === 'order'; },
        number: text => readNumber(text) > 0,
        alaska: text => readAlaska(text) !== null,
        code: text => readCode(text).kind !== 'unknown',
        text: () => true
    };

    // Do these cells hold service codes? Digits alone, or HHG on every row, could be anything. Both 4 and T could not.
    const clearlyCodes = values => share(values, FITS.code) >= 0.8 && (values.some(text => {
        const { kind, name, bare } = readCode(text);
        return kind === 'covered' ? name !== '2' : kind === 'other' && !bare;
    }) || (values.some(text => /^[jt]$/i.test(text)) && values.some(text => /^[2-8]$/.test(text))));

    // Up to 300 rows from all through the file, to see what a column holds
    function sampleOf(rows) {
        const step = Math.max(1, Math.floor(rows.length / 300));
        return rows.filter((_, i) => i % step === 0);
    }
    const columnValues = (rows, column) => rows.map(row => trimmed(row.cells[column])).filter(Boolean);
    const share = (values, test) => values.length ? values.filter(test).length / values.length : 0;
    const middle = numbers => [...numbers].sort((a, b) => a - b)[numbers.length >> 1];

    /* The row with the headings: the one among the first 40 where the most columns are recognized.
       A merged cell above, such as "Pickup" over "Planned" and "Actual", is read together with the ones below. */
    function findHeadings(table) {
        const { rows, merges = [] } = table;
        const first = rows.slice(0, 40);
        const spread = first.map(row => {
            const cells = row.cells.map(trimmed);
            for (const m of merges) {
                if (row.line < m.top || row.line > m.bottom || m.bottom - m.top > 5) continue;
                const from = trimmed(rows.find(r => r.line === m.top)?.cells[m.left]);
                for (let c = m.left; from && c <= m.right; c++) cells[c] = from;
            }
            return Array.from(cells, cell => cell || '');
        });
        let best = { at: -1, points: 0, cells: [] };
        let complete = false;       // the first row with all four is taken (or the one under it, if cells are merged), so a second table further down doesn't win
        first.forEach((row, i) => {
            if ((complete && !(merges.length && i === best.at + 1)) || row.cells.some(cell => looksLikeDate(trimmed(cell)))) return;
            const above = merges.length && i ? spread[i - 1] : null;
            const pairs = above && Array.from({ length: Math.max(above.length, spread[i].length) }, (_, c) => [...new Set([above[c], spread[i][c]])].filter(Boolean).join(' '));
            for (const cells of pairs ? [spread[i], pairs] : [spread[i]]) {
                const found = {};
                cells.forEach(cell => { const m = meaningOf(cell); if (m && m.role !== 'code') found[m.role] = Math.max(found[m.role] || 0, m.points); });
                const points = Object.values(found).reduce((a, b) => a + b, 0);
                if (points < STRONG || points <= best.points) continue;
                best = { at: i, points, cells };
                complete = NEEDED.every(role => found[role] > STRONG);
            }
        });
        if (best.at >= 0) return best;

        // Nothing recognized: a first row of words only, above rows that hold dates, is still a heading row
        const wordsOnly = row => row.cells.filter(cell => trimmed(cell)).length > 1 && row.cells.every(cell => !trimmed(cell) || (!looksLikeDate(trimmed(cell)) && !(readNumber(cell) > 0)));
        const at = first.findIndex(row => row.cells.some(cell => looksLikeDate(trimmed(cell))));
        return at > 0 && wordsOnly(first[at - 1]) ? { at: at - 1, points: 0, cells: spread[at - 1] } : best;
    }

    /* Works out which column is which. Gives back:
       columns   every column, for a list to choose from
       mapping   the line with the headings, and a column number (or null) for each role
       roles     for each role how sure it is, what else it could be, and what to ask the person */
    function findColumns(table) {
        const { at, points, cells: headings } = findHeadings(table);
        const data = table.rows.slice(at + 1);
        const sample = sampleOf(data);
        const width = table.rows.reduce((most, row) => Math.max(most, row.cells.length), headings.length);

        const columns = Array.from({ length: width }, (_, index) => {
            const values = columnValues(sample, index);
            const holds = !values.length ? 'nothing' : share(values, looksLikeDate) >= 0.8 ? 'dates' : share(values, text => readNumber(text) > 0) >= 0.8 ? 'numbers' : 'text';
            // Text columns can hold people's names, so only dates and numbers get an example
            return { index, letter: letterOf(index), heading: headings[index] || '', holds, example: holds === 'dates' || holds === 'numbers' ? values[0] : '' };
        }).filter(column => column.heading || column.holds !== 'nothing');
        const nameOf = index => {
            const heading = trimmed(headings[index]);
            const column = `column ${letterOf(index)}`;
            return !heading ? column : columns.some(c => c.index !== index && c.heading === heading) ? `"${heading}" (${column})` : `"${heading}"`;
        };

        const mapping = { headings: at < 0 ? null : table.rows[at].line };
        const roles = {};
        const byContents = !points;

        const meanings = columns.map(({ index, heading }) => {
            const found = meaningOf(heading);
            if (!found || (byContents && found.role !== 'code')) return null;
            if (found.role === 'code') return codeColumn(found, index, columnValues(data, index), simple(heading));
            const values = columnValues(sample, index);
            const fits = share(values, text => FITS[ROLES[found.role].type](text, table));
            return { ...found, index, fits, empty: !values.length, heading: found.points, points: found.points - (!data.length ? 0 : !values.length ? 50 : fits < 0.3 ? 60 : 0) };
        }).filter(Boolean);
        const guess = byContents ? guessColumns(table, columns.filter(c => !meanings.some(m => m.index === c.index && m.points > STRONG)), sample) : null;

        for (const role in ROLES) {
            const { type, label, ask = label } = ROLES[role];
            const needed = NEEDED.includes(role);
            const list = meanings.filter(m => m.role === role).sort((a, b) => b.points - a.points);
            // "Market" beside "Code of Service" isn't a second candidate. If it says something else, the row gets a note.
            const strong = list.filter(m => m.points > STRONG && (role !== 'code' || certain(m.points) === certain(list[0].points)));
            const answer = { column: null, sure: true, guessed: false, needed, others: [], ask: '' };
            if (byContents && !(role === 'code' && strong.length)) {
                answer.column = guess[role] ?? null;
                answer.sure = answer.column === null && !needed;
                answer.guessed = answer.column !== null;
                if (answer.column !== null) answer.ask = `Is ${nameOf(answer.column)} the ${ask}?`;
            } else if (list.length && (needed || strong.length)) {
                answer.column = list[0].index;
                answer.others = (strong.length ? strong : list).slice(1).map(m => m.index);
                if (role !== 'name' && strong.length > 1 && !(role === 'code' && sameCodes(data, strong))) {
                    answer.sure = false;
                    answer.ask = `${listed(strong.map(m => nameOf(m.index)))} could ${strong.length === 2 ? 'both' : 'all'} be the ${ask}. Which one should be used?`;
                } else if (!strong.length || (data.length && list[0].fits < 0.5) || list[0].unsure) {
                    const onlyEmpty = list.length === 1 && list[0].empty && list[0].heading > STRONG;      // right heading, nothing filled in yet
                    answer.sure = onlyEmpty;
                    if (!onlyEmpty) answer.ask = `Is ${nameOf(answer.column)} the ${ask}?`;
                }
            }
            if (answer.column === null && needed) {
                answer.sure = false;
                answer.others = columns.filter(c => c.holds === (type === 'date' ? 'dates' : 'numbers') && !meanings.some(m => m.index === c.index && m.points > STRONG)).map(c => c.index);
                answer.ask = `No column for the ${ask} was found. Which one is it?`;
            }
            mapping[role] = answer.column;
            roles[role] = answer;
        }
        // Called a service code, but nothing in it reads like one
        const unread = mapping.code === null ? columns.find(({ index, heading }) => SERVICE_CODE.test(simple(heading)) && meanings.some(m => m.index === index && m.role === 'code' && !m.empty)) : null;
        const unreadCode = unread ? nameOf(unread.index) : '';
        return { columns, mapping, roles, unreadCode, ready: NEEDED.every(role => mapping[role] !== null), sure: [...NEEDED, 'alaska', 'code'].every(role => roles[role].sure) };
    }

    // Goes through every row, because one Code 4 among empty cells matters as much as a full column.
    // "Code of Service" is only passed over when next to nothing in it reads like a service code. "Code" with nothing but
    // digits could be any list of numbers: hardly any may be over 8, and unless they are all 2 the person is asked.
    function codeColumn(found, index, cells, heading) {
        const values = cells.filter(text => !/^[-–—]+$/.test(text));
        const fits = share(values, FITS.code);
        const digits = /^ codes? $/.test(heading) && values.every(text => !FITS.code(text) || /^\d(\.0+)?$/.test(text));
        const otherNumbers = digits && values.some(text => /^\d+$/.test(text) && !FITS.code(text));
        const isOne = certain(found.points) < 2 ? clearlyCodes(values) : fits >= (SERVICE_CODE.test(heading) ? 0.1 : otherNumbers ? 0.8 : 0.3);
        return { ...found, index, fits, unsure: digits && values.some(text => readCode(text).kind === 'other'), empty: !values.length, heading: found.points, points: found.points - (isOne ? 0 : 100) };
    }

    // Two columns that let through the same rows, such as "COS" and "COS Description": either will do
    const sameCodes = (rows, [first, ...others]) => rows.every(({ cells }) => {
        const [is, ...are] = [first, ...others].map(m => /covered|none/.test(readCode(cells[m.index]).kind));
        return are.every(so => so === is);
    });

    // No headings to go by, so look at what the columns hold. The person is always asked about these.
    function guessColumns(table, columns, sample) {
        const code = columns.find(({ index }) => clearlyCodes(columnValues(sample, index)));
        const guess = code ? { code: code.index } : {};
        columns = columns.filter(c => c !== code);
        const day = value => Number(readDate(value, table.date1904).date) || 0;
        const dates = columns.filter(c => c.holds === 'dates')
            .map(c => ({ index: c.index, at: middle(columnValues(sample, c.index).map(day).filter(Boolean)) }))
            .filter(c => c.at).sort((a, b) => a.at - b.at);
        if (dates.length === 1) guess.load = dates[0].index;
        if (dates.length === 2) {
            const weekApart = dates[1].at - dates[0].at > 7 * 864e5;       // too long for pack to pickup
            [guess[weekApart ? 'load' : 'pack'], guess[weekApart ? 'rdd' : 'load']] = dates.map(d => d.index);
        }
        if (dates.length > 2) [guess.pack, guess.load, guess.rdd] = [dates[0].index, dates[1].index, dates.at(-1).index];

        // Weight and miles: whichever way round gives the most RDDs that match, else the bigger numbers are the weight
        const numbers = columns.filter(c => c.holds === 'numbers').map(c => ({ index: c.index, values: columnValues(sample, c.index).map(readNumber) }))
            .filter(({ values }) => values.every(n => !(n > 200000)) && !(values.length > 2 && values.every((n, i) => !i || n === values[i - 1] + 1)))
            .map(c => ({ index: c.index, size: middle(c.values.filter(n => n > 0)) })).sort((a, b) => b.size - a.size).slice(0, 6);
        let most = -1;
        const few = sample.slice(0, 40);
        for (const weight of numbers) for (const miles of numbers) {
            if (weight === miles) continue;
            const same = few.filter(({ cells }) => {
                const r = Calc.calculate({ load: trimmed(cells[guess.load]), weight: readNumber(cells[weight.index]), distance: readNumber(cells[miles.index]) });
                return !r.errors && Number(r.rdd) === day(cells[guess.rdd]);
            }).length;
            if (same > most) { most = same; guess.weight = weight.index; guess.miles = miles.index; }
        }
        if (numbers.length === 1) guess[numbers[0].size > TRANSIT.rows.at(-1).miles ? 'weight' : 'miles'] = numbers[0].index;

        // A shipment number: letters and digits, a different one on every row, and not a Social Security number
        const named = columns.find(({ index, holds }) => {
            const values = columnValues(sample, index);
            return holds !== 'dates' && !numbers.some(n => n.index === index) && new Set(values).size === values.length &&
                share(values, text => /^[a-z0-9-]{6,20}$/i.test(text) && /\d{4}/.test(text) && !/^\d{3}-?\d\d-?\d{4}$/.test(text)) >= 0.8;
        });
        if (named) guess.name = named.index;
        return guess;
    }

    // The last step of every way of reading: find the columns, keep to the row limit and say what was done
    function finish(table) {
        if (!table.rows.length) stop('There is nothing in this file.');
        const { unreadCode, ...found } = findColumns(table);
        const start = found.mapping.headings === null ? 0 : table.rows.findIndex(row => row.line === found.mapping.headings) + 1;
        const extra = table.rows.splice(start + LIMITS.rows).length;
        table.leftOut += extra;
        if (table.rows.length === start) stop('This file has headings but no rows under them.');

        const notes = [];
        const others = (table.sheets || []).filter(sheet => !sheet.chosen);
        const alike = others.filter(sheet => sheet.hasColumns);
        if (others.length) {
            notes.push(`Reading the sheet "${table.sheet}".${alike.length ? ` ${listed(alike.map(s => `"${s.name}"`))} ${alike.length === 1 ? 'looks' : 'look'} like ${alike.length === 1 ? 'it has' : 'they have'} shipments too.` : ''}`);
        }
        if (Object.values(found.roles).some(role => role.guessed)) notes.push('No headings this page knows were found, so the columns are a guess. Check them.');
        if (unreadCode) notes.push(`${unreadCode} doesn't hold service codes this page knows, so it isn't used. The calculator covers Code D only.`);
        if (table.leftOut) notes.push(`Only the first ${count(LIMITS.rows)} rows were read. ${many(table.leftOut, 'row was', 'rows were')} left out. Split the file to check the rest.`);
        if (table.wide) notes.push(`Only the first ${LIMITS.columns} columns were read.`);
        if (table.hiddenRows) notes.push(`${many(table.hiddenRows, 'hidden row is', 'hidden rows are')} included.`);
        if (table.unsaved) notes.push(`${many(table.unsaved, 'formula has', 'formulas have')} no saved answer. If something is missing, open the file in Excel, save it and try again.`);
        const { rows, kind, name = '', sheet = '', sheets = [], leftOut, date1904 = false, merges = [] } = table;
        return { ok: true, kind, name, sheet, sheets, date1904, rows, leftOut, merges, ...found, notes };
    }


    /* ---------- Reading: the way in ---------- */

    const starts = (bytes, ...codes) => codes.every((code, i) => bytes[i] === code);

    /* `source`: a File or an ArrayBuffer. `name`: the file's name, for an ArrayBuffer. `sheet`: read this one.
       Goes by what is in the file, not by the end of its name. Never throws: { ok: false, message } if it can't be read. */
    async function read(source, { name = source?.name || '', sheet } = {}) {
        try {
            const tooBig = size => { if (size > LIMITS.fileBytes) stop(`This file is over ${LIMITS.fileBytes / 1048576} MB. Copy just the rows you need into a new file and try again.`); };
            tooBig(source.size ?? source.byteLength);
            let buffer = source;
            if (source.arrayBuffer) {
                try { buffer = await source.arrayBuffer(); } catch { stop("The browser couldn't open this file. If it is open in Excel, close it. If it is on a shared drive, copy it to this computer. Then try again."); }
            }
            const bytes = new Uint8Array(buffer);
            tooBig(bytes.length);
            if (!bytes.length) stop('This file is empty.');
            if (starts(bytes, 0x50, 0x4B, 3, 4) || starts(bytes, 0x50, 0x4B, 5, 6)) return await readExcel(bytes, name, sheet);
            if (starts(bytes, 0xD0, 0xCF, 0x11, 0xE0)) {
                // Excel hides a password-protected workbook in the old file format
                const locked = new TextDecoder('utf-16le').decode(bytes.subarray(0, bytes.length & ~1)).includes('EncryptedPackage');
                stop(locked ? 'This file needs a password. Save a copy without the password and try again.' : `This is an older Excel file (.xls). Open it in Excel. ${SAVE_AS}`);
            }
            if (starts(bytes, 0x89, 0x50, 0x4E, 0x47) || starts(bytes, 0xFF, 0xD8, 0xFF) || starts(bytes, 0x47, 0x49, 0x46, 0x38)) stop('This is a picture, not a spreadsheet. Choose an .xlsx or .csv file.');
            if (starts(bytes, 0x25, 0x50, 0x44, 0x46)) stop('This is a PDF, not a spreadsheet. Choose an .xlsx or .csv file.');
            return readPlain(decode(bytes), name);
        } catch (error) { return failed(error); }
    }

    // Rows copied from a spreadsheet. Works straight away, nothing to wait for.
    function readText(text) {
        try {
            if (!trimmed(text)) stop('There is nothing to read. Copy the rows from your spreadsheet, headings included, and paste them here.');
            if (text.length > LIMITS.fileBytes) stop('This is too much to paste. Load it as a file.');
            return readPlain(text, '');
        } catch (error) { return failed(error); }
    }


    /* ---------- Comparing ---------- */

    const RESULTS = { matches: 'Matches', extended: 'Extended', correct: 'Needs correction', cant: "Can't check" };

    // The day the transit times last changed. Without it in data/transit.js, the day the guide took effect.
    const tablesFrom = Calc.parseDate(TRANSIT.sameSince) || Calc.parseDate(/effective (.+)$/.exec(TRANSIT.source)?.[1]);

    const daysBetween = (from, to) => Math.round((to - from) / 864e5);
    const dayName = reason => reason === 'Closure day' ? 'a closure day' : /^(Satur|Sun)day$/.test(reason) ? `a ${reason}` : reason;
    const short = text => text.length > 40 ? `${text.slice(0, 40)}...` : text;
    const sentence = label => label[0].toUpperCase() + label.slice(1);

    function dateProblem(label, { text, why }) {
        if (why === 'empty') return `No ${label}.`;
        if (why === 'error') return `${sentence(label)} shows ${text} in the file.`;
        if (why === 'year') return `${sentence(label)} ${text} has no year.`;
        if (why === 'order') return `${sentence(label)} ${text} is not a date with the month first.`;
        if (why === 'either') return `${sentence(label)} ${text} could be month first or day first. Others in this file have the day first.`;
        return `${sentence(label)} ${short(text)} is not a date.`;
    }
    function numberProblem(label, text) {
        if (!text) return `No ${label}.`;
        if (ERROR_CELL.test(text)) return `${sentence(label)} shows ${text} in the file.`;
        return Calc.parseNumber(text) === 0 ? `${sentence(label)} is 0.` : `${sentence(label)} ${short(text)} is not a number above 0.`;
    }

    // Looks at each date column for dates such as 15/07/2026, where only the first number can be the day
    function dayOrder(table, mapping, start) {
        const found = {}, dayFirst = {};
        let example = '';
        for (const role of ['load', 'rdd', 'pack']) {
            found[role] = { day: 0, month: 0 };
            if (mapping[role] !== null) for (const { line, cells } of table.rows) {
                const text = line > start ? trimmed(cells[mapping[role]]) : '';
                const parts = text.length <= LONGEST && partsOf(text);
                if (!parts) continue;
                if (parts.dayFirst) { found[role].day++; example = example || text; }
                if (parts.monthFirst) found[role].month++;
            }
        }
        for (const role in found) {
            // A column that doesn't tell goes with the others
            const { day, month } = [found[role], ...Object.values(found)].find(({ day, month }) => day + month) || found[role];
            dayFirst[role] = day > 0 && day >= month;
        }
        return { dayFirst, example };
    }

    // Three or more of the headings, and no cell that starts with a digit, as an amount or a date would
    const isHeadings = cells => !cells.some(text => /^\s*\d/.test(text)) &&
        new Set(cells.map(text => /\d/.test(text) ? null : meaningOf(text)?.role).filter(role => NEEDED.includes(role))).size >= 3;
    const ALASKA = /\b[Aa]laska\b|\bALASKA\b|(^|[\s,])AK([\s,]+\d{5}(-\d{4})?)?\s*$/;

    /* `mapping`: as in table.mapping, or changed by the person.
       `alaska`: 'off', 'standard' or 'remote' for the whole file. When the file has an Alaska column, the column
       decides, and this is only used for rows that say yes without saying which. */
    function run(table, mapping = table.mapping, { alaska = 'off' } = {}) {
        mapping = Object.fromEntries(['headings', ...Object.keys(ROLES)].map(key => [key, /^\d+$/.test(mapping[key]) ? Number(mapping[key]) : null]));
        const rows = [], skipped = [];
        const start = mapping.headings ?? 0;
        const headings = table.rows.find(row => row.line === start)?.cells;
        const widest = table.kind === 'text' ? headings?.length ?? middle(table.rows.map(row => row.cells.length)) : Infinity;
        const totals = { rows: 0, matches: 0, extended: 0, correct: 0, cant: 0 };
        const order = dayOrder(table, mapping, start);
        // "Code 3" under "Delay Code" or "Status" is about something else. Under "Remarks" it isn't.
        const ruledOut = (column, text) => /^\s*co/i.test(text) && HEADINGS.code.never.test(simple(trimmed(headings?.[column])).replace(/ (notes?|comments?|remarks) /, ' '));
        // "Shipment type" and the like also hold other things, such as "Split", so there an unknown word is only a note
        const loose = mapping.code !== null && certain(meaningOf(table.columns.find(c => c.index === mapping.code)?.heading)?.points ?? 100) < 2;
        // One "4" or "Juneau" merged over several rows is meant for all of them, but only the first has it
        const merged = { code: {}, alaska: {} };
        for (const role in merged) for (const { left, top, bottom } of table.merges || []) {
            const text = left === mapping[role] && top > start && bottom > top ? trimmed(table.rows.find(row => row.line === top)?.cells[left]) : '';
            for (let line = top; text && line <= bottom; line++) merged[role][line] = text;
        }
        let title = null;       // the last line that isn't a shipment, if it says iHHG or the like
        let notCovered = 0, older = 0, tooFar = 0, moved = 0, unlike = 0, above = 0;

        for (const { line, cells } of table.rows) {
            const cell = role => mapping[role] === null ? '' : trimmed(cells[mapping[role]]) || merged[role]?.[line] || '';
            if (![cell('weight'), cell('miles')].some(text => readNumber(text) > 0) && ![cell('load'), cell('rdd')].some(text => readDate(text).date)) {
                const text = trimmed(cells.find(trimmed));
                if (saysOther(text)) title = { line, text };
                else if (line !== start && !isHeadings(cells)) title = null;
            }
            if (line <= start) {
                if (readDate(cell('load')).date && readDate(cell('rdd')).date) above++;
                continue;
            }
            const written = { pack: cell('pack'), load: cell('load'), weight: cell('weight'), miles: cell('miles'), rdd: cell('rdd'), alaska: cell('alaska'), code: cell('code') };

            // Headings again, further down. If they aren't the same ones, the rows below mean something else.
            const same = headings && NEEDED.every(role => mapping[role] === null || (cell(role) && simple(cell(role)) === simple(trimmed(headings[mapping[role]])))) && !cells.slice(headings.length).some(trimmed);
            if (same || isHeadings(cells)) { moved = same ? 0 : line; skipped.push(line); continue; }

            // Total lines and section titles aren't shipments
            const noDates = !written.pack && !written.load && !written.rdd;
            if (noDates && ((!written.weight && !written.miles) || cells.some(text => /^\s*(grand |sub ?)?(totals?|average|avg|count|sum)\b/i.test(text)))) { skipped.push(line); continue; }

            const [pack, load, file] = ['pack', 'load', 'rdd'].map(role => {
                const read = readDate(written[role], table.date1904);
                return read.date && order.dayFirst[role] && partsOf(read.text)?.swapped ? { text: read.text, why: 'either' } : read;
            });
            const weight = readNumber(written.weight, 'weight');
            const miles = readNumber(written.miles, 'miles');
            let problems = [];
            const notes = [];

            if (!load.date) problems.push(dateProblem('pickup date', load));
            if (!(weight > 0)) problems.push(numberProblem('weight', written.weight));
            if (!(miles > 0)) problems.push(numberProblem('mileage', written.miles));

            let place = alaska;
            if (mapping.alaska !== null) {
                place = readAlaska(written.alaska);
                if (place === 'yes') place = alaska === 'off' ? null : alaska;
                if (!place) problems.push(`The Alaska column says ${short(written.alaska)}. Is it ${Object.values(TRANSIT.alaska).map(n => `+${n}`).join(' or ')} days?`);
            }

            const code = readCode(written.code);
            const otherCode = code.kind === 'other';
            const askCode = `The service code column says ${short(written.code)}. Is it Code D?`;
            if (otherCode) problems = [`${code.name} shipment. The calculator covers Code D only.`];      // nothing else about the row matters then
            if (code.kind === 'unknown' && !loose) problems.unshift(ERROR_CELL.test(written.code) ? `Service code shows ${written.code} in the file.` : askCode);

            // Here the cells don't belong to their columns, so nothing else about the row can be trusted
            const split = ['weight', 'miles'].some(role => mapping[role] !== null && /^\d{1,3}$/.test(cell(role)) && /^\d{3}$/.test(trimmed(cells[mapping[role] + 1])));
            const tooWide = cells.length > widest && (split || cells.slice(widest).some(trimmed));
            if (tooWide) problems = ['This row has more cells than there are columns. Is there a comma in a number, such as 5,000?'];
            if (moved) { problems = [`The columns change at line ${moved}. Check the rows below it as a separate file.`]; unlike++; }

            // The pack date never changes the RDD, so a wrong one is only a note
            let answer = null;
            if (!problems.length) {
                answer = Calc.calculate({ load: Calc.toUS(load.date), weight, distance: miles, alaska: place });
                if (answer.errors) {
                    const guideEnds = TRANSIT.rows.at(-1).miles;
                    if (miles > guideEnds) tooFar++;
                    problems.push(miles > guideEnds ? `${count(miles)} miles is over the guide's highest, ${count(guideEnds)}.` : `${Object.values(answer.errors).join('. ')}.`);
                    answer = null;
                }
            }
            if (!file.date && !tooWide && !moved && !otherCode) problems.push(dateProblem('RDD', file));

            const closed = file.date && Calc.nonBusinessReason(file.date);
            let result = 'cant', off = null, reason = problems.join(' '), explained = false;
            if (!problems.length) {
                off = daysBetween(answer.rdd, file.date);
                result = off === 0 ? 'matches' : off > 0 ? 'extended' : 'correct';
                reason = '';
                if (off > 0) reason = `${many(off, 'day')} later than the calculator's ${Calc.toUS(answer.rdd)}.`;
                if (off < 0) reason = `${many(-off, 'day')} too early. Should be ${Calc.toUS(answer.rdd)}.`;
                explained = off < 0 && file.date >= answer.rawRdd;       // never moved to a business day
                if (explained) reason += ` ${Calc.toUS(file.date)} is ${dayName(closed)}.`;

                if (file.date < load.date) notes.push("The file's RDD is before the pickup date.");
                if (Math.abs(off) > 180) notes.push('Check the year.');
                const swapped = off && Calc.parseDate(partsOf(load.text)?.swapped);
                if (swapped) {
                    const other = Calc.calculate({ load: Calc.toUS(swapped), weight, distance: miles, alaska: place });
                    if ([file.date, Calc.parseDate(partsOf(file.text)?.swapped)].some(date => Number(date) === Number(other.rdd))) notes.push(`It matches if the pickup date has the day first and means ${Calc.toUS(swapped)}.`);
                }
            }
            if (closed && !explained && !otherCode) notes.unshift(`The file's RDD, ${Calc.toUS(file.date)}, is ${dayName(closed)}.`);
            if (answer && off !== 0 && tablesFrom && load.date < tablesFrom) {
                if (off) older++;
                notes.push(`Pickup is before ${Calc.toUS(tablesFrom)}. Transit times may have been different then.`);
            }
            if (pack.date && load.date && load.date < pack.date) notes.push(`Pickup is before the pack date, ${Calc.toUS(pack.date)}.`);
            if (!pack.date && pack.why !== 'empty') notes.push(dateProblem('pack date', pack));
            if (answer && place === 'off') {
                if (cells.some((text, i) => i !== mapping.alaska && ALASKA.test(text))) notes.push('This row mentions Alaska, but no days were added for it.');
                else if (miles > 3000) notes.push('Over 3,000 miles. Alaska shipment?');
            }
            if (answer) {
                const sign = cells.find((text, i) => i !== mapping.code && (OCONUS.test(text) ? place === 'off' && code.kind !== 'covered' : saysOther(text) && !ruledOut(i, text)));      // Alaska is OCONUS and still Code D
                if (code.kind === 'unknown') notes.push(askCode);
                if (sign) notes.push(`This row says ${trimmed(sign)}. The calculator covers Code D only.`);
                else if (title) notes.push(`Line ${title.line}, above this row, says ${title.text}. The calculator covers Code D only.`);
            }
            if (answer && miles < 10) notes.push(`Mileage is ${miles}. Check it.`);
            if (answer && (weight < 200 || weight > 30000)) notes.push(`Weight is ${count(weight)} lbs. Check it.`);

            if (!answer && code.kind !== 'none' && code.kind !== 'covered') notCovered++;
            totals.rows++;
            totals[result]++;
            rows.push({
                line, name: cell('name'), result, label: RESULTS[result], off, reason, notes,
                pack: pack.date || null, load: load.date || null, weight: weight > 0 ? weight : null, miles: miles > 0 ? miles : null, alaska: place, code: code.name,
                rdd: answer?.rdd || null, days: answer?.days ?? null, fileRdd: file.date || null, written
            });
        }

        const notes = [];
        if (skipped.length) notes.push(`${many(skipped.length, 'row has', 'rows have')} no shipment on ${skipped.length === 1 ? 'it' : 'them'}, such as a total: ${skipped.length === 1 ? 'line' : 'lines'} ${skipped.slice(0, 5).join(', ')}${skipped.length > 5 ? ' and more' : ''}.`);
        if (above) notes.push(`${many(above, 'row', 'rows')} above the headings, on line ${start}, ${above === 1 ? 'was' : 'were'} not checked.`);
        if (mapping.alaska !== null && alaska !== 'off') notes.push('This file has an Alaska column. Rows where it is empty get no Alaska days.');
        if (unlike) notes.push(`There is a second set of headings that isn't like the first. ${many(unlike, 'row under it was', 'rows under it were')} not checked.`);
        const twice = NEEDED.filter(role => mapping[role] !== null).find((role, i, all) => all.findIndex(other => mapping[other] === mapping[role]) < i);
        if (twice) notes.push(`The ${ROLES[twice].label} is set to the same column as something else. Choose another one.`);
        if (order.example) notes.push(`Dates are read with the month first, but some have the day first, like ${order.example}. Check the others in this file as well.`);
        if (totals.rows - totals.cant >= 5 && !totals.matches) notes.push('No row matches. Check that the columns are the right ones.');
        if (older) notes.push(`${many(older, 'difference is', 'differences are')} on pickups before ${Calc.toUS(tablesFrom)}, when transit times may have been different.`);
        if (notCovered >= 5 && notCovered === totals.rows) notes.push('No row is Code D. Check that the service code column is the right one.');
        if (tooFar > totals.rows / 4) notes.push('Many rows are over the highest miles. Are weight and miles the wrong way round?');
        return { rows, totals, skipped, notes, table, mapping, alaska };
    }


    /* ---------- Giving it back ---------- */

    /* Excel runs a cell that starts with = + - or @ as a formula. An apostrophe in front stops that.
       Plain numbers such as -5, +16 or -1,234.50 are left alone. */
    const harmless = text => /^\s*[=+\-@＝＋－＠]/.test(text) && !/^\s*(-+|[+-]?\$?(\d[\d,]*(\.\d*)?|\.\d+)%?)\s*$/.test(text) ? `'${text}` : text;
    const csvCell = value => {
        const text = String(value ?? '');
        return /[",;\t\r\n]|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };

    // The rows stay on the same lines as in the file. Starts with a mark that tells Excel it is UTF-8.
    function toCSV({ rows, table, mapping }) {
        const answers = new Map(rows.map(row => [row.line, row]));
        const heading = table.rows.find(row => row.line === mapping.headings)?.cells.map(trimmed);
        const again = heading ? heading.findIndex((_, i) => ADDED.every((name, n) => heading[i + n] === name)) : -1;       // a file this made before
        const columns = Array.from({ length: table.rows.reduce((most, row) => Math.max(most, row.cells.length), 0) }, (_, i) => i)
            .filter(i => again < 0 || i < again || i >= again + ADDED.length);
        const lines = [];
        const write = (cells, added = []) => lines.push([...columns.map(i => harmless(cells[i] ?? '')), ...added].map(csvCell).join(','));

        if (!heading) write([], ADDED);
        const keepBlank = (table.rows.at(-1)?.line ?? 0) - table.rows.length < 1000;
        let last = 0;
        for (const { line, cells } of table.rows) {
            for (last++; keepBlank && last < line; last++) lines.push('');
            last = line;
            const row = answers.get(line);
            const given = [...cells];
            for (const role of ['code', 'alaska']) if (row?.written[role]) given[mapping[role]] = trimmed(cells[mapping[role]]) ? cells[mapping[role]] : row.written[role];      // a merged cell counts on every row
            write(given, line === mapping.headings ? ADDED : row ? [row.rdd ? Calc.toUS(row.rdd) : '', row.label, row.off ?? '', harmless([row.reason, ...row.notes].filter(Boolean).join(' '))] : []);
        }
        if (table.leftOut) write([], ['', '', '', `${many(table.leftOut, 'more row was', 'more rows were')} left out.`]);
        return `\uFEFF${lines.join('\r\n')}\r\n`;
    }

    return { read, readText, run, toCSV, canReadExcel, ROLES, RESULTS, LIMITS, accept: '.csv,.xlsx,.xlsm,.txt,.tsv' };
})();
