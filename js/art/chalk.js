/* SIDEWALK CHALK: draws the letters of the date and gives every day of the hopscotch court its place.
   css/art/chalk.css does the rest. How a style's script works is in js/art.js. */
(() => {
    /* The two pictures of letters. For each letter: where it is and how large with the room around it, in pixels of the
       picture. `cap` is how tall a letter is, `edge` the room at its sides, `above` the room over it, `extra` what its colored shadow adds on the
       right. A 2 behind a letter marks its second drawing, for a letter that comes twice in a word */
    const LETTERS = {
        big: {
            width: 1720, height: 1362, cap: 188.8, edge: 28.8, above: 28.8, extra: 18.9, at: {
                ',': [0, 0, 118, 294], 'A': [120, 0, 198, 265], 'B': [320, 0, 196, 265], 'C': [518, 0, 201, 265], 'D': [721, 0, 196, 265], 'E': [919, 0, 197, 265], 'F': [1118, 0, 204, 265],
                'G': [1324, 0, 198, 265], 'H': [0, 296, 198, 265], 'I': [200, 296, 134, 265], 'J': [336, 296, 198, 265], 'L': [536, 296, 196, 265], 'M': [734, 296, 236, 265], 'N': [972, 296, 194, 265],
                'O': [1168, 296, 198, 265], 'P': [1368, 296, 202, 265], 'R': [0, 563, 213, 265], 'S': [215, 563, 205, 265], 'T': [422, 563, 197, 265], 'U': [621, 563, 199, 265], 'V': [822, 563, 198, 265],
                'Y': [1022, 563, 199, 265], '0': [1223, 563, 206, 265], '1': [1431, 563, 170, 265], '2': [0, 830, 202, 265], '3': [204, 830, 198, 265], '4': [404, 830, 200, 265], '5': [606, 830, 201, 265],
                '6': [809, 830, 203, 265], '7': [1014, 830, 202, 265], '8': [1218, 830, 200, 265], '9': [1420, 830, 204, 265], 'U2': [0, 1097, 199, 265], 'E2': [201, 1097, 197, 265], 'R2': [400, 1097, 213, 265],
                'A2': [615, 1097, 198, 265], '12': [815, 1097, 170, 265], '22': [987, 1097, 202, 265]
            }
        },
        small: {
            width: 1190, height: 698, cap: 110.0, edge: 36.0, above: 18, extra: 11.0, at: {
                'A': [0, 0, 154, 173], 'D': [156, 0, 153, 173], 'E': [311, 0, 153, 173], 'F': [466, 0, 157, 173], 'H': [625, 0, 154, 173], 'I': [781, 0, 116, 173], 'M': [899, 0, 198, 173],
                'N': [0, 175, 152, 173], 'O': [154, 175, 153, 173], 'R': [309, 175, 162, 173], 'S': [473, 175, 158, 173], 'T': [633, 175, 153, 173], 'U': [788, 175, 155, 173], 'W': [945, 175, 198, 173],
                'Y': [0, 350, 155, 173], '0': [157, 350, 158, 173], '1': [317, 350, 137, 173], '2': [456, 350, 156, 173], '3': [614, 350, 153, 173], '4': [769, 350, 155, 173], '5': [926, 350, 155, 173],
                '6': [0, 525, 157, 173], '7': [159, 525, 156, 173], '8': [317, 525, 155, 173], '9': [474, 525, 157, 173], ',': [633, 525, 114, 173], '2b': [749, 525, 156, 173]
            }
        }
    };
    // A steady wobble: the same place always gets the same nudge, between -1 and 1
    const wobble = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

    const $id = id => document.getElementById(id), px = n => `${n.toFixed(2)}px`;
    const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
    const wide = () => innerWidth >= 960;
    const textSize = () => parseFloat(document.documentElement.dataset.size) || 1;
    let art, hero, stats, letters, route, wear, sway, words, shown, answered;
    let here = false;       // the pictures of the letters are loaded

    /* ---------- The date ---------- */

    function word(text, set, row) {
        const { at, edge, extra } = LETTERS[set], used = {};
        const list = [...text.toUpperCase()].map(letter => {
            if (letter === ' ') return { letter, room: LETTERS[set].cap * .3 };
            const second = used[letter] && at[`${letter}2`];
            used[letter] = !second;
            const piece = second || at[letter];
            return { letter, piece, room: piece[2] - 2 * edge - extra };
        });
        return { set, row, list, width: list.reduce((sum, { room }) => sum + room, 0) };
    }
    // Returns true when the date on the page is a different one now
    function build(answer) {
        const text = answer ? Calc.toLong(answer.rdd) : '';
        if (text === shown) return false;
        const last = words;
        shown = text;
        letters.replaceChildren();
        words = null;
        if (!text) return true;
        const [weekday, month, day, year] = text.split(' ');
        words = [word(weekday, 'small', 0), word(`${month} ${day}`, 'big', 1), word(year, 'small', 2)];
        words.forEach(({ set, row, list }) => list.forEach((item, i) => {
            if (!item.piece) return;
            item.el = document.createElement('i');
            // Only the letters that changed are drawn again (.new)
            item.el.className = `${set} ${last?.[row].list[i]?.letter === item.letter ? '' : 'new'}`;
            item.el.style.setProperty('--i', i + row * 5);
            letters.append(item.el);
        }));
        return true;
    }

    /* How large a word gets in a space. A long one gets narrower letters first, up to `taller` than usual,
       and only then smaller ones. Returns the scale across and down, its height and its width */
    function measure({ set, list, width }, cap, room, taller = 1.45) {
        const one = LETTERS[set], space = cap * (set === 'big' ? .025 : .06), gap = space * (list.length - 1);
        const down = cap / one.cap, across = Math.min(down, (room - gap) / width), scale = Math.min(down, across * taller);
        return { across, scale, cap: scale * one.cap, width: width * across + gap, gap: space };
    }
    function place({ set, row, list }, size, left, top) {
        const { width, height, cap, edge, above } = LETTERS[set], { across, scale, gap } = size;
        // The comma of the weekday sits a little high, clear of the month under it
        list.forEach(({ letter, el, piece, room }, i) => {
            if (el) {
                const [x, y, w, h] = piece, n = i + row * 11;
                Object.assign(el.style, {
                    left: px(left - edge * across), top: px(top - (above + (set === 'small' && letter === ',' ? cap * .16 : 0)) * scale + wobble(n) * size.cap * .012), width: px(w * across), height: px(h * scale),
                    rotate: `${(wobble(n + 40) * 1.3).toFixed(2)}deg`,
                    backgroundSize: `${px(width * across)} ${px(height * scale)}`, backgroundPosition: `${px(-x * across)} ${px(-y * scale)}`
                });
            }
            left += room * across + gap;
        });
    }
    // The real words get the size and width of the drawn ones they lie on. All are measured at once, before their widths are set
    function lie(list) {
        const set = (name, value) => art.set(hero, name, value);
        list.forEach(({ name, size, top }) => {
            const font = size.cap / .74;
            set(`--${name}-size`, px(font));
            if (top !== undefined) set(`--${name}-at`, px(top - font * .13));
            set(`--${name}-wide`, '1');
        });
        return list.map(({ el }) => el.offsetWidth);
    }

    /* The weekday and the month share the height above the facts, and the year stands beside the facts.
       What a long month leaves free goes to the weekday */
    function fit() {
        const r = rem(), room = hero.clientWidth, heading = hero.querySelector('h2').offsetWidth + r * .4, heroTop = hero.offsetTop + hero.offsetParent.offsetTop;
        const lightAt = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--light-at'));
        // Set where it is used. On the whole page, every element would be worked out again
        const yearRoom = value => [stats, $id('notes')].forEach(el => art.set(el, '--year-room', value));
        // The light over the letters gets smaller, or goes, where words need the room
        const light = (taken, under) => {
            const high = (heroTop + under) / r - lightAt;
            const size = Math.min(27.5, (room - Math.max(taken, heading)) / r - .1, high * 2.5);
            art.set(wear, '--top-size', size < 11 ? '0 0' : `${size.toFixed(2)}rem ${(size * .4).toFixed(2)}rem`);
            sway.style.setProperty('--branch', `${(size < 11 ? 0 : size * .36).toFixed(2)}rem`);      // its shadow stays off the old drawings
        };
        if (!wide()) art.set(wear, '--top-size', null);
        if (!words) {
            // Clear puts a button beside the sentence
            const ends = [...$id('lead').children].map(el => el.getBoundingClientRect().right);
            return wide() && light(Math.max(...ends) - hero.getBoundingClientRect().left + r * 1.9, r * 7);
        }
        const [weekday, date, year] = words, from = hero.querySelector('h2').offsetHeight + r * .5;
        const [first, second, last] = ['.rdd-weekday', '.rdd-date', '.rdd-year'].map(name => hero.querySelector(name));
        let end, small, big, small2, yearAt;
        if (wide()) {
            // Too narrow for the year beside the facts: then it stands above them. With larger text the facts have two lines and take less width
            const beside = innerWidth / r > (textSize() > 1 ? 70 : 74), facts = stats.offsetTop - hero.offsetTop;
            // The facts keep their size, and the year gets what they leave it
            const wideFacts = Math.max(...[...stats.children].map(el => el.offsetLeft + el.offsetWidth)) - stats.firstElementChild.offsetLeft;
            small2 = measure(year, Math.min(r * 3.3, stats.offsetHeight * 1.02), beside ? Math.max(r * 2, room - wideFacts - r * 1.4) : room);
            yearRoom(beside ? px(small2.width + r * 1.3) : '0px');
            yearAt = beside ? facts + (stats.offsetHeight - small2.cap) * .35 : facts - small2.cap - r * .8;
            end = (beside ? facts : yearAt) - r * .75;
            const free = end - from;
            big = measure(date, free * .66, room, 1.58);
            small = measure(weekday, Math.min((free - big.cap) / 1.35, big.cap * .62), room * .97);
            // A large weekday gives up a little of its size when that lets the light beside it be more than a speck
            const spare = Math.max(.8, (room - r * 18) / small.width);
            if (spare < 1 && small.width * spare < room - r * 14) small = measure(weekday, small.cap * spare, small.width);
        } else {
            // On a phone the year stands beside the first fact, under the date
            big = measure(date, room * .27, room);
            small = measure(weekday, big.cap * .6, room * .96);
            small2 = measure(year, r * 2.7, room * .36);
            yearRoom(px(small2.width + r * 1.2));
        }
        // Whatever height is left over goes between the lines
        const least = Math.max(r * .7, small.cap * .24), gaps = wide() ? Math.max(least, (end - from - small.cap - big.cap) / 2) : least;
        const top = from + (wide() ? Math.max(0, gaps - least) * .6 : 0), line = top + small.cap + Math.min(gaps, Math.max(least, r * 1.3));
        yearAt ??= line + big.cap + r * 1.35;
        place(weekday, small, r * .35, top);
        place(date, big, r * .25, line);
        place(year, small2, r * .35, yearAt);
        const [weekdayWide, dateWide, yearWide] = lie([{ name: 'weekday', el: first, size: small, top }, { name: 'date', el: second, size: big, top: line }, { name: 'year', el: last, size: small2 }]);
        const font = small2.cap / .74, across = big.width / dateWide || 1;
        if (weekdayWide) art.set(hero, '--weekday-wide', (small.width / weekdayWide).toFixed(4));
        if (dateWide) art.set(hero, '--date-wide', (big.width / dateWide).toFixed(4));
        // The year is inside the date's span, so it is placed from there
        art.set(hero, '--year-at', px(yearAt - font * .13 - (line - big.cap / .74 * .13)));
        art.set(hero, '--year-left', px(r * .1 / across));
        art.set(hero, '--year-wide', (small2.width / yearWide / across).toFixed(4));
        art.set(hero, '--tall', px(line + big.cap + r * 1.1));
        if (wide()) light(small.width, line + r * .5);
    }

    /* ---------- The hopscotch court ---------- */

    const set = (el, name, value) => art.set(el, name, value), monthName = date => date.toLocaleDateString('en-US', { month: 'short' });
    function put(cell, i, x, y, r) {
        set(cell, '--x', px(x + wobble(i + 9) * r * .04));
        set(cell, '--y', px(y + wobble(i) * r * .06));
        set(cell, '--turn', `${(wobble(i + 70) * 1.4).toFixed(2)}deg`);
    }

    /* The name of a month always belongs to its first day: over the square (`over`), or inside it when the place above is taken */
    function name(cell, date, over) {
        const both = parseFloat(route.style.getPropertyValue('--s')) >= 28;
        set(cell, 'data-month', date ? monthName(date) : null);
        set(cell, 'data-in', date && !over ? (both ? 'both' : 'only') : null);
    }

    /* One square for each day and a house for the RDD. A Saturday and its Sunday lie side by side, like the pairs of a real
       court. A line of the court always falls on the gap between the slabs. When the squares would get too small for their
       numbers the court gets a second row, and then, if they still are, rows without pairs */
    function court(answer) {
        const cells = [...$id('route-days').children], due = cells.findIndex(cell => cell.matches('.due'));
        art.set(route, 'data-court', answer && due > 0 ? '' : null);
        if (!route.hasAttribute('data-court')) { art.set(route, 'data-rows', null); return; }
        const day = i => Calc.addDays(answer.rdd, i - due), days = cells.slice(0, due).map((cell, i) => ({ cell, i, date: day(i) }));
        const pairs = [];
        days.forEach(one => {
            const last = pairs.at(-1);
            if (one.date.getDay() === 0 && last?.at(-1).date.getDay() === 6) last.push(one); else pairs.push([one]);
        });
        $id('route-key').querySelectorAll('span').forEach(item => { if (item.textContent.includes(' (')) art.set(item, 'data-short', item.textContent.split(' (')[0]); });
        // When the RDD itself is the only day that was moved it is drawn as the house, so no square has the dashed line to explain
        const dashed = cells.some(cell => cell.matches('.moved:not(.due)'));
        $id('route-key').querySelectorAll('span').forEach(item => { if (item.querySelector('.moved')) art.set(item, 'data-none', dashed ? null : ''); });
        if (!wide()) return walk(cells[due], days, pairs);
        const r = rem(), width = route.clientWidth, height = route.clientHeight, line = r * 1.35;       // a line for the names
        const joint = document.querySelector('.controls').offsetWidth, tall = height - line, left = r * .75;
        const house = Math.min(tall * 1.2, r * 9.75), right = width - r * .5 - house * .86;
        // In a low window the buttons reach down into the court, so the squares begin below them
        const from = route.getBoundingClientRect(), down = Math.max(0, $id('calculate').getBoundingClientRect().bottom + r * .3 - from.top), space = tall - down;
        const plan = (columns, rows, high) => {
            const per = Math.ceil((columns.length + rows - 1) / rows), most = Math.min(r * 3.1, space / (rows * high));
            let step = 0, before = 0;
            for (let n = 1; n <= per; n++) {
                const size = Math.min(most, (joint - left) / n, n < per ? (right - joint) / (per - n) : most);
                if (size > step - .01) { step = size; before = n; }
            }
            return { columns, rows, high, per, step, start: joint - before * step };
        };
        const single = days.map(one => [one]);
        const plans = [plan(pairs, 1, 1.92), plan(pairs, 2, 1.96), plan(single, 2, 1.1), plan(single, 3, 1.02)];
        const best = plans.find(({ step }) => step >= Math.max(25, r * 1.62)) || plans.reduce((a, b) => b.step > a.step ? b : a);
        const { columns, rows, per, step, start } = best, row = rows > 1 ? space / rows : space;
        const short = rows * per - columns.length, begin = [0];
        // Only the last row goes up to the house. The others stop at least a square before it, clear of the roof
        for (let n = 0; n < rows; n++) begin.push(begin[n] + per - (n < rows - 1 ? Math.floor((short + n) / (rows - 1)) : 0));
        set(route, 'data-rows', rows > 1 ? String(rows) : null);
        set(route, '--s', px(step));
        // Larger text makes the squares smaller, but not the numbers in them
        set(route, '--figure', px(Math.max(12, Math.min(step * Math.min(.56, .44 * textSize()), r * 1.35))));
        const middle = n => rows > 1 ? down + row * (n + .5) : tall - step * .96;
        const tag = Math.max(12, r * .875) + r * .3, half = column => (column.length === 2 ? .96 : .48) * step;       // how much height a month's name takes
        let load;
        columns.forEach((column, c) => {
            const n = begin.findIndex((from, i) => c >= from && c < begin[i + 1]), x = start + (c - begin[n]) * step;
            column.forEach(({ cell, i, date }, j) => {
                const y = middle(n) + (column.length === 2 ? (j ? 0 : -step * .96) : -step * .48);
                put(cell, i, x, y, r);
                if (date.getDate() === 1) {
                    // What is above it: the row before, the buttons, or nothing
                    const before = n ? columns.slice(begin[n - 1], begin[n]).filter((_, k) => Math.abs(k - (c - begin[n])) < 2) : [];
                    const taken = n ? middle(n - 1) + Math.max(0, ...before.map(half)) : x < joint ? down : 0;
                    name(cell, date, !j && y - taken >= tag);
                } else name(cell);
                if (cell.matches('.load')) load = { x: x + step / 2, pair: [c - 2, c - 1, c, c + 1, c + 2].some(k => columns[k]?.length === 2) };
            });
        });
        const end = start + per * step - house * .115, home = cells[due];
        // The house gets smaller when the smoke from its chimney would rise into a fact or a note
        const above = [...document.querySelectorAll('#stats > div, #notes:not([hidden]) li')].map(el => el.getBoundingClientRect());
        const free = tall + from.top - Math.max(...above.filter(one => one.right - from.left > end + house * .6).map(one => one.bottom), -Infinity);
        const size = Math.max(tall * .8, Math.min(house, step * 3.6, (free - r * .2) / 1.12));
        set(route, '--house', px(size));
        set(home, '--x', px(end + (house - size) * .115));
        set(home, '--y', px(tall - size * 1.1195));
        names({ r, width, joint, tall, load, rows, end: end + size * .5 });
    }

    /* On a phone the court goes back and forth over the walk: as many rows as it takes, with squares that are easy to read.
       A trip of many weeks has no pairs, so its rows are lower. The names stand above and below, set by the stylesheet */
    function walk(home, days, pairs) {
        const r = rem(), width = Math.max($id('route-days').clientWidth, r * 12);
        // The house is about two squares wide and ends the last row. As few rows as the smallest square allows
        const plan = (columns, least) => {
            for (let rows = 1; ; rows++) {
                const per = Math.max(3, Math.ceil((columns.length + 2) / rows)), step = Math.min(r * 3.3, width / (per + .1));
                if (step >= least || per === 3) return { columns, rows, per, step };
            }
        };
        let best = plan(pairs, r * 2.2);
        const single = best.rows > 5;
        if (single) best = plan(days.map(one => [one]), r * 1.85);
        const { columns, rows, per, step } = best, house = step * 2.05, begin = [0];
        for (let n = 1; n <= rows; n++) begin.push(n === rows ? columns.length : Math.min(n * per, columns.length - (rows - n)));
        let top = 0;
        set(route, 'data-rows', null);
        set(route, '--s', px(step));
        set(route, '--figure', px(Math.max(12, Math.min(step * .42, r * 1.2))));
        for (let n = 0; n < rows; n++) {
            const row = columns.slice(begin[n], begin[n + 1]), tall = step * (single ? 1.08 : row.some(({ length }) => length === 2) ? 2.02 : 1.2);
            // The name of a month needs room over its first square, and the roof over the last row
            const named = (c, j) => row[c][j].date.getDate() === 1 || !n && !c && !j;
            const room = Math.max(...row.map((column, c) => named(c, 0) ? r * 1.15 - (column.length === 1 && !single ? tall / 2 - step * .48 : 0) : 0), n === rows - 1 ? house * 1.12 - tall : 0, 0);
            const middle = top + room + tall / 2;
            row.forEach((column, c) => column.forEach(({ cell, i, date }, j) => {
                put(cell, i, c * step, middle + (column.length === 2 ? (j ? 0 : -step * .96) : -step * .48), r);
                name(cell, named(c, j) && date, !j);
            }));
            top += room + tall + r * .3;
            if (n < rows - 1) continue;
            set(home, '--x', px(row.length * step - house * .1));
            set(home, '--y', px(top - r * .3 - house * 1.1195));
            set(route, '--house', px(house));
        }
        set(route, '--court-tall', px(top));
    }

    /* The names under the court: pack date, pickup and RDD under their squares, and what the colors mean where there is room.
       No name runs over the gap between the slabs */
    function names({ r, width, joint, tall, load, rows, end }) {
        const pickup = $id('route-load'), rdd = $id('route-rdd'), key = $id('route-key'), pack = route.querySelector('.route-top span:not(.month)');
        const at = {}, put = (name, x, y) => { const el = { pack, pickup, rdd, key }[name]; at[name] = x; art.set(el, '--at-x', px(x)); art.set(el, '--at-y', px(y)); };
        const clear = (x, size) => {
            x = Math.max(r * .6, Math.min(x, width - size - r * .6));
            if (x < joint - r * .4 && x + size > joint + r * .4) x = x + size / 2 < joint ? joint - size - r * .4 : joint + r * .5;
            return x;
        };
        art.set(route, 'data-tight', null);
        // Every name is measured once, before any of them moves
        const measure = () => ({ pickup: pickup.offsetWidth, rdd: rdd.offsetWidth, pack: pack ? pack.offsetWidth : 0 });
        let widths = measure();
        const y = tall + r * .1, last = clear(end - widths.rdd / 2, widths.rdd);
        put('rdd', last, y);
        if (rows > 1) {
            let from = r * .8;
            if (pack) { put('pack', clear(from, widths.pack), y); from = clear(from, widths.pack) + widths.pack + r * 1.2; }
            from = clear(from, widths.pickup);
            put('pickup', from, y);
        } else {
            let x = clear(load.x - widths.pickup / 2, widths.pickup);
            if (pack) {
                // The pack date stands left of the pickup date, or right of it when it is too early for the court
                const space = widths.pack + r * 1.1, packed = route.querySelector('.route-days .pack');
                if (packed) {
                    if (x - space < r * .6 && r * .6 + space + widths.pickup < joint) x = r * .6 + space;
                    put('pack', Math.max(r * .6, x - space), y);
                } else put('pack', clear(x + widths.pickup + r * 1.1, widths.pack), y);
            }
            put('pickup', x, y);
        }
        const ends = () => Math.max(at.pickup + widths.pickup, pack ? at.pack + widths.pack : 0);
        // An early pack date has a long name. Without room for all three they stand close together, over the gap if they must
        if (pack && ends() > last - r * .6) {
            art.set(route, 'data-tight', '');
            widths = measure();
            put('pack', r * .6, y);
            put('pickup', r * 1.4 + widths.pack, y);
        }
        const taken = ends() + r * 1.4;
        // The key stands between the names, right of the gap, or right of the house after a short trip
        const starts = [Math.max(taken, joint + r * .6), Math.max(last + widths.rdd + r * 1.6, end + r * 6)];
        const room = [last - r * 1.2, width - r * .5];
        art.set(key, 'data-snug', null);
        let size = key.offsetWidth;
        const place = () => starts.findIndex((x, i) => x + size <= room[i]);
        let pick = place();
        // A little smaller before it goes
        if (pick < 0) { art.set(key, 'data-snug', ''); size = key.offsetWidth; pick = place(); }
        art.set(key, 'data-fits', pick < 0 ? null : '');
        if (pick >= 0) put('key', pick ? starts[1] : starts[0] + (room[0] - starts[0] - size) / 2, y);
    }

    /* ---------- The message and the page ---------- */

    const over = () => document.documentElement.scrollHeight - innerHeight;
    /* The message is written as large as its panel allows. The visitor's own wording can be longer than the panel even at
       the smallest size. Then it scrolls inside, so the date and the sticks stay in view */
    function write() {
        const text = $id('message-text'), set = (name, value) => art.set(text, name, value), r = rem();
        ['--most', 'data-most', '--message-size'].forEach(name => set(name, null));
        art.set(document.documentElement, 'data-tall', null);
        if (!wide()) return;
        for (const size of [1.0625, 1, .9375, .875, .84375, .8125]) {
            if (size * r < 12.5) break;
            set('--message-size', `${size}rem`);
            if (over() <= 0 && text.scrollHeight <= text.parentElement.clientHeight - text.offsetTop - art.foot() + 1) return;
        }
        // Smaller writing that doesn't save the page from scrolling helps nobody
        const least = over();
        if (least > 0) for (const size of [1.0625, 1, .9375, .875]) { set('--message-size', `${size}rem`); if (over() <= least) break; }
        // It ends above the rim, a line of chalk and a little room higher than the sheet
        const extra = over(), tall = text.offsetHeight - extra - r * 1.1;
        if (extra > 0 && App.type() in App.ownWording && tall > r * 9) { set('--most', px(tall - 1)); set('data-most', ''); }
        // When the page is taller than the window, the sticks stay in view on their own strip of ground
        art.set(document.documentElement, 'data-tall', over() > 1 ? 'true' : null);
    }

    // A long note may reach the light over the court, or the puddle. Then that one isn't there. Its upper .85rem is only specks
    function makeRoom() {
        const css = getComputedStyle(document.documentElement), size = name => parseFloat(css.getPropertyValue(name)) * rem();
        const last = document.querySelector('#notes:not([hidden]) li:last-child'), top = route.getBoundingClientRect().top + size('--sunk') - size('--mid-tall');
        art.set(document.body, 'data-low-note', wide() && last && last.getBoundingClientRect().bottom > top + rem() * .85 ? '' : null);
    }

    function settle() {
        write();
        fit();
        court(answered);
        makeRoom();
    }
    // The real date is hidden only while there are drawn letters to see in its place
    function dress() {
        art.set(hero, 'data-laid', words ? '' : null);
        art.set(hero, 'data-drawn', here && words ? '' : null);
    }
    function findLetters() {
        const color = art.color();
        here = false;
        art.pictures(['letters-big', 'letters-small'], ok => {
            if (color !== art.color()) return;      // the color changed again meanwhile
            here = ok;
            dress();
            if (words) fit();       // the real date has small letters again, and another width
        });
        dress();
    }

    Art.style('chalk', {
        enter(kit) {
            art = kit;
            const screen = document.querySelector('.screen');
            hero = screen.querySelector('.hero');
            stats = $id('stats');
            route = $id('route');
            wear = document.querySelector('.wear');
            shown = null;
            letters = art.add(hero, 'div', 'letters');
            sway = art.add(wear.parentElement, 'i', 'sway', document.querySelector('.top'));
            art.watch(document.querySelector('.body'), settle);
            art.watch($id('message-text'), settle);
            document.fonts.ready.then(() => { if (shown !== null) settle(); });
            findLetters();
        },
        // The same date again, such as Enter pressed twice, leaves the letters alone
        date(answer, fresh) {
            const first = !words, changed = build(answer);
            answered = answer;
            if (changed) hero.classList.toggle('draw', Boolean(words) && (fresh || !first) && art.moving());
            dress();
            settle();
        },
        look() { findLetters(); settle(); },
        leave() {
            shown = null;
            words = null;
            hero.classList.remove('draw');
        }
    });
})();
