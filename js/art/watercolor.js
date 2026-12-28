/* WATERCOLOR: the date lettered with a brush, and the dabs of paint on the day strip.
   css/art/watercolor.css does the rest. How a style's script works is in js/art.js. */
(() => {
    /* The picture of letters. For each letter: left, top, width, height, then where it goes from the start of the letter
       and from the line it stands on, and how far to the next one. `em` is the size they were painted at.
       Letters that often come twice have a second or third version, so no two in a date are quite the same */
    const PICTURE = {
        em: 196, width: 1500, height: 1057, letters: {
            'J': [[267, 0, 151, 202, -14, -159, 100.4]], 'F': [[0, 207, 177, 189, -14, -158, 108.0]], 'M': [[363, 207, 229, 187, -14, -158, 184.6]],
            'A': [[592, 207, 169, 187, -14, -158, 125.8]], 'S': [[761, 207, 177, 187, -14, -158, 137.6]], 'O': [[1291, 0, 185, 190, -14, -159, 141.7]],
            'N': [[938, 207, 195, 187, -14, -158, 133.9]], 'D': [[1133, 207, 194, 187, -14, -158, 152.5]], 'T': [[177, 207, 186, 189, -14, -158, 115.2]],
            'W': [[0, 396, 253, 187, -14, -158, 186.8]], 'a': [[838, 929, 130, 122, -14, -103, 92.1], [968, 929, 130, 122, -14, -103, 92.1]],
            'b': [[694, 0, 135, 198, -14, -177, 92.5]], 'c': [[118, 929, 124, 127, -14, -107, 82.3]],
            'e': [[1297, 763, 118, 128, -14, -106, 79.2], [0, 929, 118, 128, -14, -106, 79.2]],
            'g': [[829, 0, 151, 194, -34, -108, 88.2], [980, 0, 151, 194, -34, -108, 88.2]], 'h': [[545, 0, 149, 200, -14, -176, 101.3]],
            'i': [[0, 763, 113, 166, -14, -148, 46.3]], 'l': [[138, 0, 129, 205, -14, -176, 46.3]], 'm': [[242, 929, 189, 127, -14, -107, 149.9]],
            'n': [[613, 763, 149, 133, -14, -109, 105.8], [762, 763, 149, 133, -14, -109, 105.8]], 'o': [[431, 929, 125, 127, -14, -106, 86.4]],
            'p': [[0, 0, 138, 207, -14, -121, 97.6]], 'r': [[1049, 763, 124, 129, -14, -108, 79.0], [1173, 763, 124, 129, -14, -108, 79.0]],
            's': [[351, 763, 131, 137, -14, -113, 94.8], [482, 763, 131, 137, -14, -113, 94.8]],
            't': [[113, 763, 119, 157, -14, -134, 69.0], [232, 763, 119, 157, -14, -134, 69.0]],
            'u': [[556, 929, 141, 125, -14, -107, 96.8], [697, 929, 141, 125, -14, -107, 96.8]], 'v': [[911, 763, 138, 132, -14, -108, 87.8]],
            'y': [[1131, 0, 160, 192, -32, -107, 95.8]], 'd': [[418, 0, 127, 202, -14, -177, 84.9]],
            '0': [[162, 583, 173, 179, -14, -158, 126.6], [471, 583, 173, 179, -14, -158, 126.6]],
            '1': [[335, 583, 136, 179, -14, -156, 85.8], [644, 583, 136, 179, -14, -156, 85.8]],
            '2': [[574, 396, 155, 182, -14, -156, 110.5], [890, 396, 155, 182, -14, -156, 110.5], [1045, 396, 155, 182, -14, -156, 110.5]],
            '3': [[780, 583, 145, 175, -14, -154, 108.8], [925, 583, 145, 175, -14, -154, 108.8]], '4': [[1236, 583, 172, 173, -14, -153, 111.7]],
            '5': [[1070, 583, 166, 174, -14, -153, 105.4]], '6': [[1200, 396, 162, 180, -14, -157, 110.7], [0, 583, 162, 180, -14, -157, 110.7]],
            '7': [[253, 396, 166, 185, -14, -157, 109.2]], '8': [[419, 396, 155, 183, -14, -160, 111.5]], '9': [[729, 396, 161, 182, -14, -156, 108.6]],
            ',': [[1098, 929, 75, 89, -14, -41, 47.0]]
        }
    };

    const { em: EM, letters: LETTERS } = PICTURE;
    const advance = letter => LETTERS[letter] ? LETTERS[letter][0][6] / EM : .24;
    const length = text => [...text].reduce((sum, letter) => sum + advance(letter), 0);
    const LINE = .86;               // where the letters stand, from the top of their line
    const YEAR = .6, GAP = .16;     // the year is smaller than the day, and stands a little apart
    const LONGEST_ROW = 31;         // more days than this take two rows, and on a phone as many as fit
    const wideWindow = () => innerWidth >= 960;
    const remSize = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

    let art, scene, order, hero, facts, notes, route, letters, skyline, rows, shown, answer;
    let here = false;               // the picture of the letters is loaded

    // Sets a style or a data attribute, and only when it is another value: every change makes the browser work the page out again
    function put(el, name, value) {
        const now = name.startsWith('data-') ? el.getAttribute(name) : el.style.getPropertyValue(name) || null;
        if (now !== (value === null ? null : String(value))) art.set(el, name, value);
    }

    /* ---------- The date ---------- */

    // Returns true when the date on the page is a different one now
    function build() {
        const text = answer ? Calc.toLong(answer.rdd) : '';
        if (text === shown) return false;
        const last = rows ? [...rows.weekday.letters, ...rows.date.letters] : [];
        shown = text;
        letters.replaceChildren();
        rows = null;
        if (!text) return true;
        const [weekday, month, day, year] = text.split(' '), used = {};
        let count = 0;
        const word = (text, scale = 1, left = 0) => [...text].flatMap(letter => {
            const at = left;
            left += advance(letter) * scale;
            if (!LETTERS[letter]) return [];
            const version = used[letter] = (used[letter] ?? -1) + 1;
            const el = document.createElement('i');
            // Only letters that were not there before are brushed on
            if (last[count]?.letter !== letter) el.className = 'new';
            el.style.setProperty('--i', count++);
            letters.append(el);
            return { el, letter, scale, left: at, shape: LETTERS[letter][version % LETTERS[letter].length] };
        });
        const main = `${month} ${day}`;
        rows = {
            weekday: { letters: word(weekday), width: length(weekday) },
            date: { letters: [...word(main), ...word(year, YEAR, length(main) + GAP)], width: length(main) + GAP + length(year) * YEAR }
        };
        return true;
    }

    // The real date is hidden only while there are painted letters to see in its place
    function dress() { put(hero, 'data-cut', here && rows ? '' : null); }
    function findLetters() {
        const color = art.color();
        here = false;
        art.pictures(['date'], ok => {
            if (color !== art.color()) return;      // the color changed again meanwhile
            here = ok;
            dress();
            settle();
        });
        dress();
    }

    function place(row, size, top) {
        const px = n => `${n.toFixed(2)}px`;
        row.letters.forEach(({ el, scale, left, shape: [x, y, width, height, right, down] }) => {
            const unit = size * scale / EM;
            Object.assign(el.style, {
                left: px(left * size + right * unit), top: px(top + LINE * size + down * unit),
                width: px(width * unit), height: px(height * unit),
                backgroundSize: `${px(PICTURE.width * unit)} ${px(PICTURE.height * unit)}`, backgroundPosition: `${px(-x * unit)} ${px(-y * unit)}`
            });
        });
    }

    /* Sizes the date to the room it has: as wide as the sky left of the message, and down to the roofs. The weekday
       shares its line with the facts and the notes, so it gives way when they are long. */
    function fit() {
        if (!rows) return;
        const rem = remSize(), wide = wideWindow();
        // On a phone the painting ends right beside the date: leave the last letter some sky
        const width = hero.clientWidth * (wide ? 1 : .97), from = hero.querySelector('h2').offsetHeight;
        const most = Math.min(width / rows.date.width, (wide ? 12.6 : 9) * rem);
        const set = (el, name, value) => put(el, name, `${value.toFixed(1)}px`);
        let size = most, small, top, line, beside, below = 0;
        if (wide) {
            const end = skyline.offsetTop - hero.offsetTop;
            set(order, '--beside', 0);
            const title = hero.querySelector('.abbr'), heading = hero.offsetLeft + title.offsetLeft + title.offsetWidth + rem;
            const free = order.clientWidth, needs = facts.offsetWidth + 2 + getComputedStyle(order).getPropertyValue('--clear') * rem, inset = hero.offsetLeft;
            // Long notes may wrap, but no shorter than the facts over them
            const layout = () => {
                small = Math.min(size * .56, 6.4 * rem, Math.max(size * .34, 3 * rem, (free - needs - inset - 1.1 * rem) / rows.weekday.width));
                beside = Math.min(Math.max(inset + 22.6 * rem, inset + rows.weekday.width * small + 1.1 * rem), Math.max(free - needs, inset + rows.weekday.width * small + 1.1 * rem));
                set(order, '--beside', beside);
                // Under the heading, if they would run into it
                set(order, '--facts-at', beside < heading ? from - .5 * rem : 0);
                set(order, '--notes-at', facts.offsetTop + facts.offsetHeight + .45 * rem);
                below = (notes.hidden ? facts : notes).offsetTop + (notes.hidden ? facts : notes).offsetHeight - hero.offsetTop;
                top = from + .1 * rem;
                // Capitals start .06 under the top of their line, and the year .4 of the size lower
                line = Math.max(top + small * .89, below + .3 * rem - size * .03);
            };
            layout();
            // Too low: halve the range a few times to find the largest that fits
            const fits = () => line + size * .92 <= end;
            if (!fits()) {
                let low = 3 * rem, high = size;
                for (let i = 0; i < 7; i++) {
                    size = (low + high) / 2;
                    layout();
                    if (fits()) low = size; else high = size;
                }
                size = low;
                layout();
            }
            // Many notes push the date down: the weekday grows into the gap that leaves over it, and moves closer
            if (line - top > small * .89 + 1) {
                small = Math.max(small, Math.min((line - top) / .89, size * .85, (beside - inset - 1.1 * rem) / rows.weekday.width));
                top += (line - top - small * .89) * .6;
            }
            // Room to spare: a little of it goes above the date
            const spare = Math.max(0, end - line - size * .92);
            line += spare * .35;
            top += spare * .15;
        } else {
            small = Math.min(size * .62, width / rows.weekday.width);
            top = from + .1 * rem;
            line = top + small;
        }
        place(rows.weekday, small, top);
        place(rows.date, size, line);
        set(hero, '--weekday-size', small); set(hero, '--weekday-at', top);
        set(hero, '--date-size', size); set(hero, '--date-at', line);
        // As far down as the longest tail of this date
        const tail = Math.max(...rows.date.letters.map(({ scale, shape: [, , , height, , down] }) => (down + height - 12) * scale));
        if (!wide) set(hero, '--tall', line + size * (LINE + tail / EM));
    }


    /* ---------- The day strip ---------- */

    // The paint goes from the pickup's color to the delivery's in twelve steps, however many days there are
    function dab() {
        const cells = [...document.getElementById('route-days').children];
        if (!cells.length) return;
        const spread = cells.findLastIndex(cell => cell.classList.contains('spread')), last = cells.length - 1;
        cells.forEach((cell, i) => {
            const has = name => cell.classList.contains(name);
            put(cell, '--n', i);
            if (has('spread') || has('pack') || has('load') || has('due')) return;
            if (has('port')) put(cell, '--c', (has('off') ? 2 : 0) + i % 2);
            else put(cell, '--c', Math.max(0, Math.min(11, Math.round((i - spread) / (last - spread) * 11.4))));
        });
        [...document.getElementById('route-key').children].filter(item => item.textContent.includes(' (')).forEach(item => put(item, 'data-short', item.textContent.split(' (')[0]));
    }

    function wrap() {
        const strip = document.getElementById('route-days'), count = strip.children.length;
        if (!count || !strip.offsetWidth) return;
        const longest = wideWindow() ? LONGEST_ROW : Math.min(LONGEST_ROW, Math.floor(strip.offsetWidth / (1.45 * remSize())));
        const lines = Math.min(Math.ceil(count / longest), wideWindow() ? 2 : 9);
        put(route, 'data-rows', lines);
        put(route, '--per', Math.ceil(count / lines));
    }

    // Each tag goes under its own day, and moves over where two would meet
    function tag() {
        const cell = document.querySelector('#route-days .load'), rem = remSize();
        if (!cell) return;
        const strip = cell.parentElement, load = document.getElementById('route-load'), rdd = document.getElementById('route-rdd');
        const pack = document.querySelector('#route-top span:not(.month)'), packed = document.querySelector('#route-days .pack');
        // A dab is as wide as its day, up to a point
        const wide = Math.min(cell.offsetWidth, 5.5 * rem);
        put(route, '--wide', (wide / (2.4375 * rem) * .985).toFixed(3));
        if (!wideWindow()) return;      // a phone has a line for each
        const edge = (cell.offsetWidth - wide) / 2;
        const end = route.dataset.rows === '2' ? strip.offsetWidth : strip.offsetWidth - rdd.offsetWidth - rem;
        let at = Math.min(cell.offsetLeft + edge, end - load.offsetWidth);
        if (pack) {
            const to = packed ? Math.max(0, Math.min(packed.offsetLeft + packed.offsetWidth - edge - pack.offsetWidth, end - pack.offsetWidth - load.offsetWidth - rem)) : 0;
            at = Math.max(at, to + pack.offsetWidth + rem);
            put(route, '--pack-at', `${to.toFixed(1)}px`);
        }
        put(route, '--load-at', `${Math.max(0, at).toFixed(1)}px`);
        // The key goes in what is left of that line, with the holidays by name if they fit too
        const two = route.dataset.rows === '2', key = document.getElementById('route-key'), named = [...key.children].filter(item => item.dataset.short);
        const from = two ? 0 : at + load.offsetWidth + 1.75 * rem, gap = strip.offsetWidth - rdd.offsetWidth - 1.75 * rem - from;
        const names = on => named.forEach(item => put(item, 'data-short', on ? null : item.textContent.split(' (')[0]));
        put(route, 'data-key', '');
        names(true);
        if (key.offsetWidth > gap) names(false);
        if (key.offsetWidth > gap) put(route, 'data-key', null);
        put(route, '--key-at', `calc(${from.toFixed(1)}px + .875rem)`);
    }

    const over = () => document.documentElement.scrollHeight - innerHeight;

    /* The visitor's own wording can be longer than the sheet. Then it scrolls inside the message, so the strip
       stays in view. The wording that comes with the page always shows in full */
    function trim() {
        const text = document.getElementById('message-text'), rem = remSize();
        put(text, 'max-height', null);
        const extra = over(), room = text.offsetHeight - extra;
        if (extra > 0 && App.type() in App.ownWording && room > rem * 9) put(text, 'max-height', `${room - 1}px`);
    }

    function settle() {
        const root = document.documentElement;
        // How far the boxes reach, for the storm's cloud and the moon
        put(scene, '--entry', `${Math.round(document.querySelector('.controls').getBoundingClientRect().bottom + scrollY)}px`);
        if (wideWindow()) {
            // When the page is taller than the window, the message keys stay in view on their own strip of paper
            if (root.dataset.tall === 'true') put(root, 'data-tall', null);
            trim();
            put(root, 'data-tall', String(over() > 1));
        } else {
            put(root, 'data-tall', null);
            put(document.getElementById('message-text'), 'max-height', null);
        }
        wrap();
        fit();
        tag();
        // On a phone the land hangs on the day strip, or on the end of the answer while there is none
        if (!wideWindow()) put(scene, '--shore', `${Math.round((route.hidden ? order.getBoundingClientRect().bottom : route.getBoundingClientRect().top) + scrollY)}px`);
    }

    Art.style('watercolor', {
        enter(kit) {
            art = kit;
            scene = document.querySelector('.scene');
            order = document.querySelector('.order');
            hero = order.querySelector('.hero');
            [facts, notes, route] = ['stats', 'notes', 'route'].map(id => document.getElementById(id));
            shown = null;
            letters = art.add(hero, 'div', 'brushed');
            skyline = art.add(order, 'i', 'skyline');
            [document.querySelector('.screen'), document.querySelector('.controls'), hero, route].forEach(el => art.watch(el, settle));
            art.on(window, 'resize', settle);
            document.fonts.ready.then(() => { if (shown !== null) settle(); });
            findLetters();
        },
        /* A new date is brushed on. The same date again, such as Enter pressed twice, leaves it alone,
           and a changed one can be read all the while */
        date(next, fresh) {
            const first = !rows;
            answer = next;
            const changed = build();
            if (changed) letters.classList.toggle('again', !first);
            order.classList.toggle('arrive', changed && Boolean(rows) && (fresh || !first) && art.moving());
            dress();
            dab();
            settle();
        },
        look() { findLetters(); settle(); },
        leave() {
            shown = rows = answer = null;
            order.classList.remove('arrive');
        }
    });
})();
