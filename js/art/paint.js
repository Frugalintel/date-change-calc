/* PAINT PROJECT: the painted letters of the date, the day strip and how large the writing on the letter is.
   css/art/paint.css does the rest. How a style's script works is in js/art.js. */
(() => {
    /* The two pictures of letters. For each piece: where it is (left, top), how wide with the room around it, and how wide
       the letter itself is next to its height. The other numbers are in the units of the picture: `em` is how tall a letter is,
       `edge` the room around it, `tall` and `comma` the height of a piece. The last character tells apart two paintings of one letter. */
    const PIECES = {
        big: {
            width: 2048, height: 2154, em: 250, edge: 52, tall: 354, comma: 384, at: {
                'Ja': [0, 0, 249, 0.58], 'Aa': [249, 0, 304, 0.8], 'Ab': [553, 0, 304, 0.8], 'Na': [857, 0, 284, 0.72], 'Ua': [1141, 0, 279, 0.7],
                'Ub': [1420, 0, 279, 0.7], 'Ra': [1699, 0, 274, 0.68], 'Rb': [0, 354, 274, 0.68], 'Ya': [274, 354, 274, 0.68], 'Fa': [548, 354, 249, 0.58],
                'Ea': [797, 354, 254, 0.6], 'Eb': [1051, 354, 254, 0.6], 'Ec': [1305, 354, 254, 0.6], 'Ba': [1559, 354, 269, 0.66], 'Bb': [0, 708, 269, 0.66],
                'Ma': [269, 708, 329, 0.9], 'Mb': [598, 708, 329, 0.9], 'Ca': [927, 708, 274, 0.68], 'Ha': [1201, 708, 279, 0.7], 'Pa': [1480, 708, 259, 0.62],
                'Ia': [1739, 708, 164, 0.24], 'La': [0, 1062, 244, 0.56], 'Ga': [244, 1062, 289, 0.74], 'Sa': [533, 1062, 259, 0.62], 'Ta': [792, 1062, 269, 0.66],
                'Oa': [1061, 1062, 299, 0.78], 'Va': [1360, 1062, 279, 0.7], 'Da': [1639, 1062, 284, 0.72], '0a': [0, 1416, 264, 0.64], '1a': [264, 1416, 199, 0.38],
                '1b': [463, 1416, 199, 0.38], '2a': [662, 1416, 259, 0.62], '2b': [921, 1416, 259, 0.62], '3a': [1180, 1416, 259, 0.62],
                '3b': [1439, 1416, 259, 0.62], '4a': [1698, 1416, 274, 0.68], '5a': [0, 1770, 259, 0.62], '6a': [259, 1770, 259, 0.62], '7a': [518, 1770, 254, 0.6],
                '8a': [772, 1770, 259, 0.62], '9a': [1031, 1770, 259, 0.62], ',a': [1290, 1770, 169, 0.26]
            }
        },
        small: {
            width: 2048, height: 678, em: 156, edge: 32, tall: 220, comma: 238, at: {
                'Sa': [0, 0, 160, 0.62], 'Ua': [160, 0, 173, 0.7], 'Na': [333, 0, 176, 0.72], 'Nb': [509, 0, 176, 0.72], 'Da': [685, 0, 176, 0.72],
                'Db': [861, 0, 176, 0.72], 'Aa': [1037, 0, 188, 0.8], 'Ab': [1225, 0, 188, 0.8], 'Ya': [1413, 0, 170, 0.68], 'Ma': [1583, 0, 204, 0.9],
                'Oa': [1787, 0, 185, 0.78], 'Ta': [0, 220, 166, 0.66], 'Ea': [166, 220, 157, 0.6], 'Wa': [323, 220, 216, 0.98], 'Ha': [539, 220, 173, 0.7],
                'Ra': [712, 220, 170, 0.68], 'Fa': [882, 220, 154, 0.58], 'Ia': [1036, 220, 101, 0.24], '0a': [1137, 220, 163, 0.64], '0b': [1300, 220, 163, 0.64],
                '1a': [1463, 220, 123, 0.38], '2a': [1586, 220, 160, 0.62], '2b': [1746, 220, 160, 0.62], '2c': [0, 440, 160, 0.62], '3a': [160, 440, 160, 0.62],
                '4a': [320, 440, 170, 0.68], '5a': [490, 440, 160, 0.62], '6a': [650, 440, 160, 0.62], '7a': [810, 440, 157, 0.6], '8a': [967, 440, 160, 0.62],
                '9a': [1127, 440, 160, 0.62], ',a': [1287, 440, 104, 0.26]
            }
        }
    };

    const $id = id => document.getElementById(id);
    let art, screen, hero, letters, order, route, sweeps, message, text, rows, shown;
    const YEAR = .54;       // how tall the year is next to the day
    let aside = 1;          // how large the painted corner is on a phone or in a narrow window
    let loose = 0;          // how much of the room left over goes to the day strip: 0 for none, up to 1.8
    let marks = null;       // what label() found out about the strip
    let here = false;       // the pictures of the letters are loaded

    /* ---------- The date ---------- */

    // Any number from 0 to 1 that is always the same for the same place in the date
    const chance = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

    // Paints the pieces of `text` one after another. `scale` is the size of these letters next to the others in the row
    function lay(row, text, set, scale = 1) {
        const pieces = PIECES[set].at, used = {};
        [...text.toUpperCase()].forEach((letter, i) => {
            if (letter === ' ') { row.width += .3 * scale; return; }
            const comma = letter === ',', turn = chance(i + 1 + text.length);
            used[letter] = (used[letter] ?? -1) + 1;        // a letter that comes twice gets its other painting
            const piece = pieces[letter + 'abc'[used[letter]]] || pieces[`${letter}a`];
            if (comma) row.width -= .03 * scale;
            // The comma after the weekday hangs over the next row, so it is painted a little smaller and higher
            const high = comma && set === 'small' && scale === 1;
            row.letters.push({ set, letter, piece, comma, scale: high ? .84 : scale, left: row.width, turn: (turn - .5) * 4, rise: high ? -.12 : (turn - .5) * .045 });
            row.width += (piece[3] + (comma ? .03 : .088)) * scale;
        });
        return row;
    }

    // Returns true when the date on the page is a different one now
    function build(answer) {
        const text = answer ? Calc.toLong(answer.rdd) : '';
        if (text === shown) return false;
        const last = rows;
        shown = text;
        letters.replaceChildren();
        rows = null;
        if (!text) return true;
        const [weekday, month, day, year] = text.split(' ');
        const line = (words, set, scale) => lay({ letters: [], width: 0 }, words, set, scale);
        rows = [line(weekday, 'small'), line(`${month} ${day}`, 'big'), line(year, 'small', YEAR)];
        rows.forEach((row, r) => row.letters.forEach((item, i) => {
            item.el = document.createElement('i');
            // A letter that was already there stays as it is. Only the others are put on (.new)
            item.el.className = `${item.set} ${last?.[r].letters[i]?.letter === item.letter ? '' : 'new'}`;
            item.el.style.setProperty('--i', i + r * 4);
            letters.append(item.el);
        }));
        return true;
    }

    // The real date is hidden only while there are painted letters to see in its place
    function dress() {
        art.set(hero, 'data-laid', rows ? '' : null);       // fit() has a place for the date, painted or not
        art.set(hero, 'data-painted', here && rows ? '' : null);
    }
    function findLetters() {
        const color = art.color();
        here = false;
        art.pictures(['letters-big', 'letters-small'], ok => {
            if (color !== art.color()) return;      // the color changed again meanwhile
            here = ok;
            dress();
            settle();
        });
        dress();
    }

    // Puts a row of letters on the page. `size` is how tall letters at scale 1 are, `top` and `from` where they start
    function place(row, size, top, from = 0) {
        row.letters.forEach(({ el, set, piece: [x, y, wide], comma, scale, left, turn, rise }) => {
            const { width, height, tall, comma: long, edge, em } = PIECES[set];
            const unit = size * scale / em, px = n => `${(n * unit).toFixed(2)}px`;
            Object.assign(el.style, {
                left: `${(from + left * size - edge * unit).toFixed(2)}px`,
                top: `${(top + size * ((1 - scale) * .95 + rise * scale) - edge * unit).toFixed(2)}px`,
                width: px(wide), height: px(comma ? long : tall), rotate: `${turn.toFixed(2)}deg`,
                backgroundSize: `${px(width)} ${px(height)}`, backgroundPosition: `${px(-x)} ${px(-y)}`
            });
        });
    }

    const wide = () => innerWidth >= 960;
    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

    /* Sizes the date to the room it has: as wide as the sheet, down to the facts under it, and clear of what is painted
       in the corner. In a single column only the width counts, and the letters make their own height.
       Returns the height that is left over */
    function fit() {
        if (!rows || !hero.clientWidth) return 0;
        const [first, second, year] = rows, look = getComputedStyle(order), big = wide(), em = rem(), number = name => parseFloat(look.getPropertyValue(name));
        const heading = hero.querySelector('h2').offsetHeight, across = hero.clientWidth, tall = hero.clientHeight, sheet = order.clientWidth, inset = hero.offsetLeft, above = hero.offsetTop;
        const wideCut = number('--clear-wide') * em * number('--smaller'), tallCut = number('--clear-tall') * em * number('--smaller');
        const from = heading + em * (big ? .65 : .6), end = big ? tall : Infinity;
        const gap = big ? .27 : .36, beforeYear = .27;     // the room between two rows, and before the year
        const down = 1.17, year2 = .72;         // the comma hangs down below the letters; how tall a year in its own line is
        // How large the date can be with the corner painted at this size
        const plan = corner => {
            const right = Math.min(across, sheet - wideCut * corner - inset - em * (big ? 0 : .6)), under = tallCut * corner - above;
            // The weekday is as tall as the date where it can be, and never less than about two thirds of it
            const least = size => Math.min(size * .68, right / first.width);
            // Where the big letters start: under the weekday, and under the corner if they reach that far
            const start = size => Math.max(from + least(size) + size * gap, second.width * size < right ? 0 : under);
            // The year stands after the day, or in a line of its own where the sheet is narrow and high
            const beside = size => (second.width + beforeYear + year.width) * size <= across && start(size) + size * down <= end
                && ((second.width + beforeYear + year.width) * size < right || start(size) + size * .45 >= under - 1);
            const below = size => second.width * size <= across && start(size) + size * (1.12 + gap + year2) <= end;
            const largest = fits => { let size = Math.min(em * 11, across / 3); while (size > 24 && !fits(size)) size *= .985; return size; };
            const one = largest(beside), two = one < end * .2 && big ? largest(below) : 0, own = two > one * 1.15, size = own ? two : one;
            return { corner, right, own, size, least: least(size), line: start(size) };
        };
        const plans = (big ? [aside, aside * .86, aside * .74] : innerWidth < 640 ? [aside] : [aside, aside * .8, aside * .66]).map(plan), most = Math.max(...plans.map(({ size }) => size));
        let { corner, right, own, size, least, line } = plans.find(({ size }) => size > most * .95);
        const foot = size * (own ? 1 + gap + year2 : down);
        const small = Math.min(size * (own ? 1.35 : 1.1), right / first.width, Math.max(least, end - foot - from - size * gap));
        line = Math.max(line, from + small + size * gap);
        // What is left over makes a year in its own line larger, and then goes above, between and below
        let spare = end < Infinity ? Math.max(0, end - line - foot) : 0;
        const left = spare, own2 = Math.min(1.05, across / (year.width / YEAR) / size, year2 + spare * .3 / size), between = line - from - small - size * gap;
        if (own) spare -= (own2 - year2) * size;
        const top = from + between * .5 + Math.min(spare * .3, size * .3);
        line += Math.min(spare * (own ? .55 : .65), size * (own ? .7 : .55));
        const under = own ? Math.min(spare * .2, size * .35) : 0;
        place(first, small, top);
        place(second, size, line);
        if (own) place(year, size * own2 / YEAR, line + under + size * (1 + gap) - size * own2 * (1 / YEAR - 1) * .95);
        else place(year, size, line, (second.width + beforeYear) * size);
        art.set(order, '--shrink', corner.toFixed(3));
        art.set(hero, 'data-year', own ? 'below' : null);
        const set = (name, value) => art.set(hero, name, `${value.toFixed(1)}px`);
        set('--weekday-size', small); set('--weekday-at', top);
        set('--date-size', size); set('--date-at', line);
        set('--tall', line + size * 1.2);
        return left;
    }

    /* ---------- The day strip ---------- */

    // One row of dabs as long as the numbers on them can be read, and two or three rows of smaller ones after that
    function paintDays(answer) {
        const strip = $id('route-days'), cells = [...strip.children];
        sweeps.forEach(sweep => art.set(sweep, 'display', 'none'));
        if (!cells.length || !route.clientWidth) return;
        const em = rem(), room = route.clientWidth, low = wide() && innerHeight / em < 46, n = cells.length;
        art.set(route, '--loose', loose.toFixed(3));
        const count = room / n >= Math.max(17, em * 1.06) ? 1 : Math.ceil(n * em * (low ? 1.25 : wide() ? 1.45 : 1.9) / room);
        const cols = Math.ceil(n / count), cell = Math.min(room / cols, em * 2.7), many = count > 1;
        const dab = em * ((many ? (low ? 3 : 3.9) : low ? 4.5 : 5.5) + .8 * Math.min(1, loose)), row = dab * (many ? .78 : .7), set = (name, value) => art.set(route, name, `${value.toFixed(2)}px`);
        art.set(route, '--cols', cols);
        set('--cell', cell); set('--dab', dab); set('--row', row);
        set('--number', Math.max(12, Math.min(em, cell * (many ? .56 : .62))));
        art.set(route, '--squeeze', (cell / (dab * .322)).toFixed(3));      // a dab is as wide as its day
        art.set(route, 'data-rows', count);

        label(answer, cells, cols, cell, many);

        // One long stroke for the pickup spread, or two where it goes on in the next row
        const runs = [];
        cells.forEach((day, i) => {
            if (!day.matches('.spread')) return;
            const last = runs.at(-1);
            if (last && last.to === i - 1 && i % cols) last.to = i; else runs.push({ from: i, to: i });
        });
        const tops = runs.map(({ from }) => cells[from].offsetTop);
        runs.slice(0, 2).forEach(({ from, to }, k) => {
            const out = cell * .5, put = (name, value) => art.set(sweeps[k], name, `${value.toFixed(1)}px`);
            // Its dry end is on the next day, unless that one has only thin paint to cover it
            const next = cells[to + 1], beyond = (to + 1) % cols && next && !next.matches('.off, .moved') ? 2.7 : 2;
            put('left', from % cols * cell - out); put('width', (to - from + 1) * cell + out * beyond);
            put('top', tops[k] + (row - dab) / 2); put('height', dab);
            art.set(sweeps[k], 'display', null);
        });
    }

    /* The words go to the day they are about: the pack date over the strip, pickup and RDD under it. With more than one row
       pickup goes over the first one too, next to the pack date or in a line of its own, and only RDD stands under the strip.
       Two that would touch move apart as long as each is still over its day */
    function label(answer, cells, cols, cell, many) {
        const em = rem(), room = route.clientWidth + em * .6, gap = em * .9;
        const load = $id('route-load'), rdd = $id('route-rdd'), pack = document.querySelector('#route-top span:not(.month)');
        const words = [pack, load, rdd].filter(Boolean), index = name => cells.findIndex(day => day.matches(name));
        const packDay = index('.pack'), loadDay = index('.load'), due = index('.due');
        words.forEach(el => art.set(el, '--tag-size', null));
        const size = parseFloat(getComputedStyle(load).fontSize), widths = new Map(words.map(el => [el, el.offsetWidth]));
        // On a small phone with large text they are written smaller
        const squeeze = (list, space) => {
            const need = list.reduce((sum, el) => sum + widths.get(el), 0), small = Math.max(12, size * space / need - .2);
            if (need > space) list.forEach(el => { widths.set(el, widths.get(el) * small / size); art.set(el, '--tag-size', `${small.toFixed(2)}px`); });
        };
        if (many) words.forEach(el => squeeze([el], room)); else { if (pack) squeeze([pack], room); squeeze([load, rdd], room - gap); }
        const middle = i => (i % cols + .5) * cell, wideOf = el => widths.get(el);
        const at = (el, i) => Math.max(0, Math.min(room - wideOf(el), middle(i) - wideOf(el) / 2));

        // The first day of a month has its name, where that is clear of a word over the first row
        const months = cells.map((_, i) => Calc.addDays(answer.rdd, i - due)).map((date, i) => date.getDate() === 1 ? [i, date.toLocaleDateString('en-US', { month: 'short' })] : null).filter(Boolean);
        const clear = (x, el, row = 0) => ([i]) => Math.floor(i / cols) !== row || middle(i) + em * 1.1 < x || middle(i) - em * 1.1 > x + wideOf(el);

        const row = Math.floor(loadDay / cols), over = many ? (row ? 'tape' : 'line') : null;
        let packed = pack && packDay >= 0 ? at(pack, packDay) : 0, loaded = at(load, loadDay), lines = 1;
        const next = over === 'line' ? loaded + wideOf(load) + gap : 0, need = () => over === 'line' ? packed + wideOf(pack) + gap - loaded : 0;
        if (pack && packDay < 0) {
            // A pack date that is before the strip is over no day, so it goes where there is room, and never in the place of a month
            const spots = [...(need() > 0 ? [] : [0]), next, ...months.filter(([i]) => i < cols).map(([i]) => Math.max(next, middle(i) + em * 1.4))];
            const free = spots.find(x => x + wideOf(pack) <= room && months.every(clear(x, pack)));
            packed = free ?? 0;
            if (free === undefined && over === 'line') lines = 2;
        } else if (pack && need() > 0) {
            const left = Math.max(0, packed - Math.max(0, middle(packDay) + cell * .3 - wideOf(pack))), right = Math.max(0, Math.min(room - wideOf(load), middle(loadDay) - cell * .3) - loaded);
            if (left + right < need()) lines = 2;
            else { const move = Math.min(right, Math.max(need() / 2, need() - left)), back = need() - move; loaded += move; packed -= back; }
        }
        const put = (el, x) => art.set(el, '--at', `${x.toFixed(1)}px`);
        art.set(route, '--lines', lines);
        art.set(load, 'data-over', over);
        art.set(load, '--row-at', over === 'tape' ? row : null);
        if (pack) put(pack, packed);
        put(load, loaded);
        put(rdd, many ? at(rdd, due) : Math.max(at(rdd, due), loaded + wideOf(load) + gap));

        const named = months.filter(month => (!pack || lines > 1 || clear(packed, pack)(month)) && (!over || clear(loaded, load, row)(month)));
        const key = [...$id('route-key').children], short = key.findIndex(item => item.dataset.short);
        marks = { packed, named, small: pack && pack.style.getPropertyValue('--tag-size'), short: short < 0 ? null : [short, key[short].dataset.short] };
        named.forEach(([i, name]) => art.set(cells[i], 'data-month', name));
    }

    // The same strip again: its days, the pack date and the key are new elements, and everything else is still in place
    function again() {
        const cells = $id('route-days').children, pack = document.querySelector('#route-top span:not(.month)');
        if (!marks || !cells.length) return;
        marks.named.forEach(([i, name]) => art.set(cells[i], 'data-month', name));
        if (marks.short) art.set($id('route-key').children[marks.short[0]], 'data-short', marks.short[1]);
        if (pack) { art.set(pack, '--at', `${marks.packed.toFixed(1)}px`); art.set(pack, '--tag-size', marks.small || null); }
    }

    /* ---------- The letter ---------- */

    const over = () => document.documentElement.scrollHeight - innerHeight;

    /* The lines of the letter lie as far apart as the sheet has room for. Where a message is short, there is a painting under it.
       The visitor's own wording can be longer than the sheet. Then it scrolls inside the message, so the tin stays in view.
       The wording that comes with the page always shows in full */
    function rule() {
        const most = value => { art.set(text, '--most', value && `${value}px`); art.set(text, 'data-most', value && ''); };
        most(null);
        if (!wide()) { art.set(text, '--line', null); art.set(message, 'data-room', null); return; }
        const size = parseFloat(getComputedStyle(text).fontSize);
        const line = size * 1.32;
        art.set(message, 'data-room', null);
        art.set(text, '--line', `${line}px`);
        // Without an answer the lines go on to the foot of the sheet, so there only the words are counted
        const words = document.createRange(), style = getComputedStyle(message);
        words.selectNodeContents(text);
        const lines = Math.round((App.answer() ? text.scrollHeight : words.getBoundingClientRect().height) / line);
        const room = message.clientHeight - (text.offsetTop + parseFloat(style.paddingBottom)) - art.foot() - 1;       // these are rounded, so 1 less
        const roomy = Math.max(line, Math.min(size * 1.75, room / lines));
        art.set(text, '--line', `${roomy.toFixed(2)}px`);
        if (room + art.foot() - lines * roomy > rem() * 6) art.set(message, 'data-room', '');
        if (over() <= 0 || !(App.type() in App.ownWording)) return;
        // The table is only so high (.body), so measure with a height that the sheet could have
        most(Math.min(text.scrollHeight, innerHeight * .7));
        const height = text.offsetHeight - over();
        most(height > rem() * 9 ? Math.floor(height) - 1 : null);
    }

    // What the kinds of paint mean is told where the date can still be large. The names of holidays are left out if they don't fit
    function explain() {
        const key = $id('route-key'), long = [...key.children].find(item => item.textContent.includes(' ('));
        art.set(route, 'data-key', !wide() || innerHeight / rem() > 49 ? '' : null);
        if (long) {
            art.set(long, 'data-short', null);
            if (key.scrollHeight > key.clientHeight + 2 || key.scrollWidth > key.clientWidth) art.set(long, 'data-short', long.textContent.split(' (')[0]);
        }
        // The words under the strip stand above it, and it can take two lines on a phone
        art.set(route, '--key-room', key.offsetHeight ? `${(key.offsetHeight + rem() * .3).toFixed(1)}px` : null);
    }

    // On a phone or in a narrow window what is painted in the corner is as large as the heading next to it leaves room for
    function corner() {
        aside = 1;
        if (wide() && !document.documentElement.dataset.narrow) return;
        const look = getComputedStyle(order), heading = document.createRange(), size = name => parseFloat(look.getPropertyValue(name));
        heading.selectNodeContents(hero.querySelector('h2'));
        const free = order.getBoundingClientRect().right - heading.getBoundingClientRect().right - rem() * .3;
        aside = Math.min(1, free / ((size('--clear-head') || size('--clear-wide')) * rem() * size('--smaller')));
        art.set(order, '--shrink', aside.toFixed(3));
    }

    // Everything the layout depends on, so that typing that changes nothing of it costs nothing.
    // The message is written after this and has a watch of its own
    let laid = '';
    const state = () => [innerWidth, innerHeight, document.body.dataset.alaska, order.textContent, ...[...document.querySelectorAll('.error:not([hidden])')].map(el => el.textContent)].join('|');
    // Runs `go` when an element has another size than the last time all was in place
    const sizes = new Map(), sizeOf = el => `${el.offsetWidth} ${el.offsetHeight}`;
    const note = () => [screen, hero, text].forEach(el => sizes.set(el, sizeOf(el)));
    const watch = (el, go) => art.watch(el, () => { if (sizes.get(el) !== sizeOf(el)) { go(); note(); } });

    function settle() {
        const answer = App.answer(), em = rem(), across = innerWidth / em;
        // Large text, or a window that isn't wide or stands upright: narrower columns ("some"), and then the message under the painting ("much")
        art.set(document.documentElement, 'data-narrow', !wide() || across > 76 ? null : across > 58 && innerHeight < innerWidth * 1.1 ? 'some' : 'much');
        art.set(document.documentElement, 'data-upright', innerHeight > innerWidth * .9 ? '' : null);
        loose = 0;
        explain();
        if (answer) paintDays(answer);
        rule();
        corner();
        const spare = fit();
        // The date can't always use all the height, because the sheet isn't wide enough. Then the strip under it has more
        if (answer && wide() && spare > em * 2) {
            loose = Math.min('upright' in document.documentElement.dataset ? 1.8 : 1.6, (spare - em) / (em * 2.6));
            paintDays(answer);
            fit();
        }
        // When the page is taller than the window, the message keys and Copy stay in view
        art.set(document.documentElement, 'data-tall', String(over() > 1));
        laid = state();
        note();
    }

    Art.style('paint', {
        enter(kit) {
            art = kit;
            screen = document.querySelector('.screen');
            order = screen.querySelector('.order');
            hero = screen.querySelector('.hero');
            message = screen.querySelector('.message');
            route = $id('route');
            text = $id('message-text');
            shown = null;
            letters = art.add(hero, 'div', 'letters');
            sweeps = [art.add(route, 'i', 'sweep'), art.add(route, 'i', 'sweep')];
            art.add(order, 'i', 'doodle');
            art.add(message, 'i', 'doodle');
            art.add(document.querySelector('.controls'), 'i', 'hand');
            art.add($id('types'), 'i', 'brush');
            watch(screen, settle);
            watch(hero, fit);
            watch(text, rule);
            document.fonts.ready.then(() => { if (shown !== null) settle(); });
            findLetters();
        },
        /* A new date is painted on the page. The same date again, such as Enter pressed twice, leaves it alone,
           and a changed one can be read all the while */
        date(answer, fresh) {
            const first = !rows;
            if (build(answer)) screen.classList.toggle('arrive', Boolean(rows) && (fresh || !first) && art.moving());
            dress();
            if (laid === state()) again(); else settle();
        },
        look() { findLetters(); settle(); },
        leave() {
            shown = null;
            rows = marks = null;
            laid = '';
            screen.classList.remove('arrive');
        }
    });
})();
