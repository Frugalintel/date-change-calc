/* CHECK RDDS: THE PANEL
   Reads a file or pasted rows, asks about columns it isn't sure of, and shows how each RDD compares with the calculator's.
   Every decision is made in check.js. This file only asks, shows and hands over.
   A file and its results are kept in memory only: nothing from them is saved, sent or put in a link, and a reload forgets them. */
const CheckPanel = (() => {
    const panel = $('check'), scroller = $('check-table');
    const number = n => n.toLocaleString('en-US');
    const plural = (n, word) => `${number(n)} ${word}${n === 1 ? '' : 's'}`;
    const sentence = text => text[0].toUpperCase() + text.slice(1);
    const phone = matchMedia('(max-width: 59.99rem)');

    // The order of the totals and of the rows: problems first. The names come from check.js
    const RESULTS = [['correct', 'warn'], ['cant', 'query'], ['extended', 'later'], ['matches', 'check']].map(([id, icon]) => ({ id, icon, name: Check.RESULTS[id] }));
    const rank = id => RESULTS.findIndex(result => result.id === id);
    const sign = id => { const el = icon(RESULTS[rank(id)].icon); el.classList.add('check-sign', id); return el; };

    // The columns, in the order of the table. One that check.js knows and this list doesn't comes last, under its own name
    const NAMES = { name: 'Shipment', pack: 'Pack', load: 'Pickup', weight: 'Weight', miles: 'Miles', alaska: 'Alaska', code: 'Service code', rdd: 'RDD' };
    const place = role => (Object.keys(NAMES).indexOf(role) + 99) % 99;
    const ROLES = Object.keys(Check.ROLES).sort((a, b) => place(a) - place(b));
    const nameOf = role => NAMES[role] || sentence(Check.ROLES[role].label);
    const ALASKA = [['off', 'No Alaska'], ...Object.entries(TRANSIT.alaska).map(([area, days]) => [area, `All +${days} days`])];

    /* What is being checked, or null: { source, name, table, mapping, alaska, unclear, problem, result, rows, show, opened, scroll }
       `alaska` is the choice for the whole file, `opened` the row last opened in the calculator */
    let file = null;
    let reading = 0;        // counts the reads, so that a slow one can't replace a newer one


    /* ---------- Steps: start, busy, ask, results ---------- */

    function show(step) {
        panel.dataset.step = step;
        panel.scrollTop = 0;
        const held = Boolean(file?.result);
        put($('check-open-label'), held ? 'Back to results' : 'Check RDDs');
        $('check-held').hidden = !held;
        put($('check-held-name'), held ? `${file.name} is still open here.` : '');
        openColumns();
    }
    const say = text => { $('check-say').textContent = ''; setTimeout(() => { $('check-say').textContent = text; }, 30); };

    // On a phone the columns are one line until it is pressed
    function openColumns() { $('check-cols').open = !phone.matches; }
    phone.addEventListener('change', openColumns);

    function open() {
        if (panel.open) return;
        panel.showModal();
        if (panel.dataset.step === 'start' && file) show(file.result ? 'results' : 'ask');
        if (panel.dataset.step === 'start') $('check-choose').focus();
        if (panel.dataset.step !== 'results') return;
        // Back in the list where it was left
        const [whole, list] = file.scroll || [0, 0];
        const { button } = file.opened || {};
        (button?.isConnected ? button : chosenTotal()).focus({ preventScroll: true });
        panel.scrollTop = whole;
        scroller.scrollTop = list;
    }
    $('check-close').addEventListener('click', () => panel.close());
    // A click outside the panel closes it
    panel.addEventListener('pointerdown', event => {
        const edge = panel.getBoundingClientRect();
        if (event.target === panel && (event.clientX < edge.left || event.clientX > edge.right || event.clientY < edge.top || event.clientY > edge.bottom)) panel.close();
    });

    // A file is held over the page. If it goes away again, a panel that opened for it closes
    let openedFor = false;
    function over(on) {
        if (on && !panel.open) { openedFor = true; open(); }
        panel.toggleAttribute('data-over', on);
        if (!on && openedFor) { openedFor = false; panel.close(); }
    }


    /* ---------- Reading ---------- */

    // `source`: a File, or the text of pasted rows. `sheet`: the name of the one to read
    async function read(source, { sheet, left = 0 } = {}) {
        const turn = ++reading;
        const pasted = typeof source === 'string', name = pasted ? 'Pasted rows' : source.name;
        const step = panel.dataset.step;
        put($('check-busy'), `Reading ${name}`);
        // A small file is there at once, without a word about it
        const slow = setTimeout(() => { show('busy'); say(`Reading ${name}`); }, 150);
        const table = pasted ? Check.readText(source) : await Check.read(source, { sheet });
        clearTimeout(slow);
        if (turn !== reading) return;

        // Too few columns for even the needed ones: there is nothing to ask about
        const short = table.ok && table.columns.length < Object.values(table.roles).filter(role => role.needed).length;
        if (!table.ok || short) {
            const message = short ? 'A pickup date, weight, miles and RDD column are needed, and there are fewer columns than that.' : table.message;
            if (sheet === undefined) return refuse(name, message);
            // Another sheet that can't be used: stay with the one that could
            file.problem = `"${sheet}" can't be checked. ${message}`;
            $('check-sheet').value = file.table.sheet;
            drawNotes();
            show(step);
            return say(file.problem);
        }
        file = { source, name, table, mapping: { ...table.mapping }, alaska: 'off', unclear: false, problem: left ? `Only ${name} was read. Check one file at a time.` : '', result: null, rows: [], show: 'all' };
        $('check-paste').value = '';
        $('check-pasted').hidden = true;
        $('check-error').hidden = true;
        drawFile();
        if (table.ready && table.sure) check(); else ask();
    }

    // Any file that can't be read ends here, with the reason
    function refuse(name, message) {
        $('check-error').replaceChildren(icon('warn'), make('span', '', `${name}: ${message}`));
        $('check-error').hidden = false;
        show('start');
        $('check-choose').focus();
    }

    function take(files) {
        openedFor = false;
        panel.removeAttribute('data-over');
        open();
        if (files.length) read(files[0], { left: files.length - 1 });
    }

    $('check-input').accept = Check.accept;
    $('check-choose').addEventListener('click', () => $('check-input').click());
    $('check-input').addEventListener('change', event => {
        const files = [...event.target.files];
        event.target.value = '';        // so that the same file can be chosen again
        if (files.length) take(files);
    });

    // Pasting anywhere in the first step: rows, or a file copied from a folder
    panel.addEventListener('paste', event => {
        const { files, types } = event.clipboardData || {};
        if (panel.dataset.step !== 'start') return;
        if (files?.length && !types.includes('text/plain')) { event.preventDefault(); return take([...files]); }
        const text = event.clipboardData?.getData('text') || '';
        if (!/\S[\r\n]+\S/.test(text)) return;
        event.preventDefault();
        read(text);
    });
    // Rows that were typed or dragged in wait for the key
    $('check-paste').addEventListener('input', () => { $('check-pasted').hidden = !$('check-paste').value.trim(); });
    $('check-pasted').addEventListener('click', () => read($('check-paste').value));

    $('check-new').addEventListener('click', () => {
        $('check-error').hidden = true;
        show('start');
        $('check-choose').focus();
    });
    $('check-back').addEventListener('click', () => { show('results'); chosenTotal().focus(); });
    $('check-clear').addEventListener('click', () => {
        file = null;
        ['file', 'count', 'busy', 'sheet', 'used', 'picks', 'questions', 'ask-notes', 'notes', 'rows'].forEach(id => $(`check-${id}`).replaceChildren());
        show('start');
        say('Results cleared.');
        $('check-choose').focus();
    });


    /* ---------- The file: its name, sheet and columns ---------- */

    const rowCount = () => file.result ? file.result.totals.rows : file.table.rows.filter(row => row.line > (file.mapping.headings ?? 0)).length;
    function drawCount() {
        const { sheet, sheets } = file.table;
        put($('check-file'), file.name);
        put($('check-count'), [sheets.length === 1 ? sheet : '', plural(rowCount(), 'row')].filter(Boolean).join(', '));
    }
    function drawFile() {
        const { sheet, sheets } = file.table;
        $('check-sheets').hidden = sheets.length < 2;
        $('check-sheet').replaceChildren(...sheets.map(({ name, hidden }) => new Option(hidden ? `${name} (hidden)` : name, name)));
        $('check-sheet').value = sheet;
        drawPicks();
        drawCount();
    }
    $('check-sheet').addEventListener('change', event => read(file.source, { sheet: event.target.value }));

    // Two columns with the same heading are told apart by their letters
    function headingOf({ heading, letter }, example) {
        const twice = file.table.columns.filter(column => column.heading === heading).length > 1;
        return [!heading ? `Column ${letter}` : twice ? `${heading} (${letter})` : heading, ...(example ? [`such as ${example}`] : [])].join(', ');
    }
    const columnOptions = (columns, examples) => columns.map(column => new Option(headingOf(column, examples && column.example), column.index));
    const group = (label, options) => { const el = Object.assign(make('optgroup'), { label }); el.append(...options); return el; };

    function pick(label, options, value, change) {
        const box = make('label', 'check-pick'), list = make('select');
        list.append(...options);
        list.value = value;
        list.addEventListener('change', () => change(list.value));
        box.append(make('span', '', label), list);
        return box;
    }

    // One list for each role: the column that is used, which can be changed in place
    function drawPicks() {
        const { table, mapping, alaska } = file;
        $('check-picks').replaceChildren(...ROLES.map(role => {
            const needed = table.roles[role].needed, at = mapping[role], options = columnOptions(table.columns);
            if (role === 'alaska') options.unshift(...ALASKA.map(([area, words]) => new Option(words, area)));
            else if (!needed) options.unshift(new Option(role === 'name' ? 'Line number' : 'Not in file', ''));
            else if (at === null) options.unshift(new Option('Not found', ''));
            const box = pick(nameOf(role), options, at ?? (role === 'alaska' ? alaska : ''), value => {
                const column = /^\d+$/.test(value);
                if (role === 'alaska') { file.alaska = column ? 'off' : value; file.unclear = false; }
                file.mapping[role] = column ? Number(value) : null;
                // While there are questions, the rows wait for the answers
                if (panel.dataset.step === 'results') check(); else markPicks();
            });
            box.dataset.role = role;
            return box;
        }), pick('Rows with only "yes"', [new Option('Choose +days', 'off'), ...ALASKA.slice(1).map(([area]) => new Option(`+${TRANSIT.alaska[area]} days`, area))], alaska, value => { file.alaska = value; check(); }));
        $('check-picks').lastChild.dataset.role = 'days';
        markPicks();
    }
    function markPicks() {
        const { table, mapping } = file, asked = panel.dataset.step === 'ask' ? questions().map(q => q.role) : [];
        [...$('check-picks').children].forEach(box => {
            const { role } = box.dataset;
            box.hidden = role === 'days' ? !file.unclear : asked.includes(role);        // a question stands below, with its own list
            box.classList.toggle('unused', role !== 'days' && mapping[role] === null && !(role === 'alaska' && file.alaska !== 'off'));
        });
        const used = ROLES.filter(role => mapping[role] !== null && !asked.includes(role)).map(role => headingOf(table.columns.find(column => column.index === mapping[role])));
        put($('check-used'), used.join(', ') || 'none yet');
    }


    /* ---------- Questions about the columns ---------- */

    const questions = () => ROLES.map(role => ({ role, ...file.table.roles[role] })).filter(q => q.ask);

    function ask() {
        const { columns } = file.table, list = questions();
        put($('check-ask-title'), list.length === 1 ? 'One question before the rows are checked' : 'Which columns are these?');
        $('check-questions').replaceChildren(...list.map(({ role, ask: text, column, others, needed }) => {
            const likely = [column, ...others].filter(at => at !== null).map(at => columns.find(c => c.index === at)).filter(Boolean);
            const rest = columns.filter(c => !likely.includes(c));
            const none = needed ? [] : [new Option(role === 'alaska' ? 'No Alaska column' : 'None of them', 'none')];
            // Where there is more than one candidate, nothing is filled in: the person has to say which
            const open = column === null || others.length > 0;
            const box = pick(text, [
                ...(open ? [new Option('Choose a column', '')] : []),
                ...(likely.length && rest.length ? [group('Most likely', columnOptions(likely, true)), group('Other columns', columnOptions(rest, true))] : columnOptions(columns, true)),
                ...none
            ], open ? '' : column, () => settle());
            box.dataset.role = role;
            return box;
        }));
        put($('check-go'), `Check ${plural(rowCount(), 'row')}`);
        show('ask');
        markPicks();
        drawNotes();
        settle();
        $('check-ask-title').focus();
        say(`${list.length === 1 ? 'One question' : `${list.length} questions`} about the columns.`);
    }
    const answers = () => [...$('check-questions').children].map(box => [box.dataset.role, box.querySelector('select').value]);
    function settle() {
        $('check-questions').querySelectorAll('.check-pick').forEach(box => box.classList.toggle('missing', !box.querySelector('select').value));
        $('check-go').disabled = answers().some(([, value]) => !value);
    }
    $('check-ask').addEventListener('submit', event => {
        event.preventDefault();
        answers().forEach(([role, value]) => { file.mapping[role] = value === 'none' ? null : Number(value); });
        drawPicks();
        check();
    });


    /* ---------- Checking ---------- */

    function check() {
        const { table, mapping, alaska } = file, first = !file.result;
        const result = file.result = Check.run(table, mapping, { alaska });
        // Rows that say yes to Alaska without saying where get their days from one choice for all of them
        if (mapping.alaska !== null && alaska === 'off') {
            file.unclear = result.rows.some(row => row.alaska === null) && Check.run(table, mapping, { alaska: Object.keys(TRANSIT.alaska)[0] }).rows.some((row, i) => row.alaska !== result.rows[i].alaska);
        }
        file.rows = [...result.rows].sort((a, b) => rank(a.result) - rank(b.result) || a.line - b.line);
        file.opened = file.scroll = null;
        if (file.show !== 'all' && !result.totals[file.show]) file.show = 'all';
        drawCount();
        drawNotes();
        drawTotals();
        drawRows();
        if (panel.dataset.step !== 'results') show('results');
        markPicks();
        if (first) chosenTotal().focus();
        const notes = $('check-notes').children.length;
        say(`${result.totals.rows ? RESULTS.map(({ id, name }) => `${name}: ${number(result.totals[id])}.`).join(' ') : ''} ${$('check-sum').textContent}${notes ? ` ${plural(notes, 'note')} about the file.` : ''}`);
    }

    // What the person has to know about the whole file, above the rows
    function drawNotes() {
        const lines = [...(file.problem ? [[file.problem, 'warn']] : []), ...file.table.notes.map(text => [text, 'info']), ...(file.result?.notes || []).map(text => [text, 'info'])];
        [$('check-notes'), $('check-ask-notes')].forEach(list => list.replaceChildren(...lines.map(([text, name]) => {
            const item = make('li');
            item.append(icon(name), make('span', '', text));
            return item;
        })));
    }

    // Where the focus goes in the results. A file without a shipment has no total to press
    const chosenTotal = () => $('check-totals').querySelector('[aria-pressed="true"]:enabled') || $('check-new');
    function drawTotals() {
        const { totals } = file.result;
        const button = (id, name, n) => {
            const el = makeButton('choice-key');
            el.dataset.show = id;
            el.disabled = !n;
            if (id !== 'all') el.append(sign(id));
            el.append(make('span', '', name), make('b', '', number(n)));
            // Pressing the chosen one again shows them all
            el.addEventListener('click', () => {
                file.show = file.show === id ? 'all' : id;
                drawRows();
                say(`${plural(file.list.length, 'row')} shown.`);
            });
            return el;
        };
        $('check-totals').replaceChildren(button('all', 'All', totals.rows), ...RESULTS.map(({ id, name }) => button(id, name, totals[id])));
        put($('check-sum'), !totals.rows ? 'No shipments were found in these rows.'
            : totals.correct ? `${number(totals.correct)} of ${number(totals.rows)} ${totals.correct === 1 ? 'needs' : 'need'} correction.`
            : totals.cant === totals.rows ? 'No row could be checked.'
            : totals.cant ? 'Nothing to correct in the rows that could be checked.' : 'Nothing to correct.');
        $('check-save').disabled = !totals.rows;
    }


    /* ---------- The rows ---------- */

    // Thousands of rows would freeze the page, so they are drawn a portion at a time as the list is scrolled
    const PORTION = 100;
    let drawn = 0;

    function drawRows() {
        file.list = file.rows.filter(row => file.show === 'all' || row.result === file.show);
        drawn = 0;
        $('check-rows').replaceChildren();
        $('check-list').setAttribute('aria-rowcount', file.list.length + 1);
        $('check-list').hidden = !file.list.length;
        $('check-totals').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', button.dataset.show === file.show));
        drawMore();
        scroller.scrollTop = 0;
        drawCopy();
    }
    function drawMore() {
        const { list } = file, next = list.slice(drawn, drawn + PORTION);
        $('check-rows').append(...next.map((row, i) => drawRow(row, drawn + i)));
        drawn += next.length;
        $('check-more').hidden = drawn >= list.length;
        put($('check-shown'), `${number(drawn)} of ${number(list.length)} rows shown.`);
    }
    // On a phone the whole panel scrolls, elsewhere the table does
    [panel, scroller].forEach(el => el.addEventListener('scroll', () => {
        if (!panel.open || panel.dataset.step !== 'results') return;
        file.scroll = [panel.scrollTop, scroller.scrollTop];
        if (drawn < file.list.length && el.scrollHeight - el.scrollTop - el.clientHeight < el.clientHeight) drawMore();
    }, { passive: true }));
    $('check-next').addEventListener('click', () => {
        const from = drawn;
        drawMore();
        const row = $('check-rows').children[from];
        (row.querySelector('button') || Object.assign(row.firstChild, { tabIndex: -1 })).focus();      // not every row can be opened
    });

    const td = (label, className, ...inside) => {
        const el = make('td', className);
        el.dataset.label = label;
        el.setAttribute('role', 'cell');
        el.append(...inside);
        return el;
    };
    const days = ({ off }) => off ? `${plural(Math.abs(off), 'day')} ${off < 0 ? 'early' : 'later'}` : '';
    const dateOr = (date, text) => date ? Calc.toUS(date) : text || '\u2013';
    // The days and the right date have their own columns, so the note starts after them
    const noteOf = row => [
        TRANSIT.alaska[row.alaska] && row.rdd ? `+${TRANSIT.alaska[row.alaska]} days for Alaska.` : '',
        row.off ? row.reason.replace(/^[\d,]+ days? (later than the calculator's|too early\. Should be) [\d/]+\.\s*/, '') : row.reason,
        ...row.notes
    ].filter(Boolean).join(' ');

    /* Only rows that the calculator can answer, or where it can point at the box that is wrong. For the others, such as
       another service code, it would show a date that isn't right. */
    const valuesOf = row => ({
        packDate: row.pack ? Calc.toUS(row.pack) : '', loadDate: row.load ? Calc.toUS(row.load) : row.written.load,
        weight: row.weight ? String(row.weight) : row.written.weight, distance: row.miles ? String(row.miles) : row.written.miles, alaska: row.alaska
    });
    const canOpen = row => {
        if (row.rdd) return true;
        const { loadDate, weight, distance } = valuesOf(row);
        return Boolean(Calc.calculate({ load: loadDate, weight, distance }).errors);
    };

    function drawRow(row, at) {
        const tr = make('tr', row.result);
        tr.setAttribute('role', 'row');
        tr.setAttribute('aria-rowindex', at + 2);
        if (at && file.list[at - 1].result !== row.result) tr.classList.add('first');       // a stronger line between two kinds
        if (row === file.opened) tr.classList.add('opened');
        const { written } = row, name = row.name || `Line ${row.line}`;
        const title = make('th', 'c-name'), who = make('span', 'c-who');
        title.scope = 'row';
        title.setAttribute('role', 'rowheader');
        title.title = `Line ${row.line} in the file`;
        who.append(sign(row.result), make('span', '', name));
        title.append(who);
        tr.append(title,
            td('Pickup', 'c-load', dateOr(row.load, written.load)),
            td('Weight', 'c-num c-weight', row.weight ? number(row.weight) : written.weight || '\u2013'),
            td('Miles', 'c-num c-miles', row.miles ? number(row.miles) : written.miles || '\u2013'),
            td('RDD in file', 'c-file', dateOr(row.fileRdd, written.rdd)),
            td('Calculator RDD', 'c-calc', dateOr(row.rdd)),
            td('Result', 'c-result', make('span', 'c-word', row.label), ' ', make('span', 'c-days', days(row))),
            td('Note', 'c-note', noteOf(row)),
            td('', 'c-open'));
        if (canOpen(row)) {
            const button = makeButton('check-link', 'Open');
            button.setAttribute('aria-label', `Open ${name} in the calculator`);
            button.addEventListener('click', () => openRow(row, tr));
            tr.lastChild.append(button);
            row.button = button;
        }
        return tr;
    }

    function openRow(row, tr) {
        $('check-rows').querySelector('.opened')?.classList.remove('opened');
        tr.classList.add('opened');
        file.opened = row;
        document.querySelectorAll('dialog[open]').forEach(dialog => dialog.close());        // Settings too, if the file was dropped over it
        App.fill(valuesOf(row));
    }


    /* ---------- Taking it away ---------- */

    // What the copy key takes: the chosen kind of row, or the ones to correct when all are shown
    const COPY = {
        correct: { words: n => `Copy the ${n} to fix`, title: n => `Please correct the RDD on ${n === 1 ? 'this shipment' : 'these shipments'}:`, end: row => `RDD ${Calc.toUS(row.fileRdd)} should be ${Calc.toUS(row.rdd)}` },
        cant: { words: n => `Copy the ${n} not checked`, title: () => 'RDDs that could not be checked:', end: row => row.reason },
        extended: { words: n => `Copy the ${n} extended`, title: () => 'Extended RDDs:', end: row => `RDD ${Calc.toUS(row.fileRdd)}, calculator ${Calc.toUS(row.rdd)}, ${days(row)}` },
        matches: { words: n => `Copy the ${n} that match`, title: () => 'RDDs that match the calculator:', end: row => `RDD ${Calc.toUS(row.fileRdd)}` }
    };
    const kind = () => file.show === 'all' ? 'correct' : file.show;
    function drawCopy() {
        const n = file.result.totals[kind()];
        $('check-copy').disabled = !n;
        $('check-copy').querySelector('use').setAttribute('href', '#i-copy');
        put($('check-copy-label'), n ? COPY[kind()].words(n === 1 ? 'one' : number(n)) : 'Nothing to fix');
    }
    const listText = () => {
        const rows = file.rows.filter(row => row.result === kind());
        return [COPY[kind()].title(rows.length), '', ...rows.map(row => {
            const pickup = row.load ? `pickup ${Calc.toUS(row.load)}, ` : '';
            return `${row.name || `Line ${row.line}`}: ${pickup}${COPY[kind()].end(row)}`;
        })].join('\n');
    };
    let copied;
    $('check-copy').addEventListener('click', async () => {
        const n = file.result.totals[kind()], done = await App.writeClipboard(listText());
        if (done) {
            $('check-copy').querySelector('use').setAttribute('href', '#i-check');
            App.forgetCopy();
        }
        put($('check-copy-label'), done ? 'Copied' : 'Copying was blocked');
        say(done ? `${plural(n, 'shipment')} copied.` : 'The browser blocked copying. Download the results instead.');
        clearTimeout(copied);
        copied = setTimeout(() => { if (file?.result) drawCopy(); }, 2500);
    });

    $('check-save').addEventListener('click', () => {
        const name = typeof file.source === 'string' ? 'rdds' : file.name.replace(/\.\w+$/, '');
        const link = Object.assign(make('a'), { href: URL.createObjectURL(new Blob([Check.toCSV(file.result)], { type: 'text/csv' })), download: `${name}-checked.csv` });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        say(`Downloading ${link.download}.`);
    });

    return { open, take, over };
})();
