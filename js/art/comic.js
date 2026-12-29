/* NEWSPAPER COMIC: the date in title lettering, and what depends on how much room there is.
   css/art/comic.css does the rest, and the page is complete without this file: the date is then plain type on a sign.
   How a style's script works is in js/art.js. The outlines of the letters are at the end of this file. */
(() => {

    // Where the light comes from in each color, and how the shadow of a letter one unit tall falls from its foot
    const LIGHT = {
        sunday: { from: [-.7, -.7], shadow: [.85, .25] }, daily: { from: [-.7, -.7], shadow: [.7, .25] },
        noir: { from: [.7, -.7], shadow: [-.85, .25] }, vintage: { from: [-.6, -.8], shadow: [.3, .28] }
    };
    // The same "random" numbers every time, so a letter doesn't change when it is drawn again
    const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;


    /* ---------- Outlines ---------- */

    const outlines = {};        // letters already unpacked
    const unpack = text => text.split('|').map(ring => {
        const steps = ring.match(/-?\d+/g).map(Number), points = [];
        for (let i = 0, x = 0, y = 0; i < steps.length; i += 2) points.push([(x += steps[i]) / 5, (y += steps[i + 1]) / 5]);
        return points;
    });
    function outline(letter) {
        return outlines[letter] ||= (([width, one, two, mouth]) => ({ width, ways: [unpack(one), unpack(two)], mouth: mouth ? unpack(mouth) : [] }))(LETTERS[letter]);
    }

    // A row of letters `size` tall standing on `base`. A letter that comes twice gets its other drawing.
    // `comma`: how far that one is lifted. After the weekday it stands on the line, or it would touch the month below
    function row(text, size, left, base, { jump = 0, comma = 0 } = {}) {
        const used = {}, letters = [];
        let x = left;
        [...text].forEach((letter, i) => {
            if (letter === ' ') { x += size * .2; return; }
            const { width, ways, mouth } = outline(letter), unit = size / 100, at = x;
            const y = base + jump * size * ((i * 37 % 7) / 6 - .5) - (letter === ',' ? comma : 0) * size;
            const place = ring => ring.map(p => [at + p[0] * unit, y - p[1] * unit]);
            used[letter] = (used[letter] ?? i) + 1;
            letters.push({ letter, rings: ways[used[letter] % 2].map(place), mouth: mouth.map(place) });
            x += (width + 3) * unit;
        });
        return { letters, end: x };
    }
    const wide = text => row(text, 1, 0, 0).end;               // width of a row one unit tall


    /* ---------- Drawing ---------- */

    const area = ring => ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
    function inside([x, y], ring) {
        let is = false;
        ring.forEach((p, i) => { const q = ring.at(i - 1); if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) is = !is; });
        return is;
    }
    function trace(pen, rings) {
        pen.beginPath();
        rings.forEach(ring => { ring.forEach((p, i) => i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1])); pen.closePath(); });
    }
    const fill = (pen, rings, color, rule) => { trace(pen, rings); pen.fillStyle = color; pen.fill(rule); };
    // The brush line round an edge: thin towards the light, heavy on the shaded side
    function brush(pen, ring, weight, light, seed, color) {
        const phase = dice(seed)() * 6, out = [], back = [];
        ring.forEach((point, i) => {
            const p = ring.at(i - 1), q = ring[(i + 1) % ring.length], x = q[0] - p[0], y = q[1] - p[1], long = Math.hypot(x, y) || 1, nx = y / long, ny = -x / long;
            const w = weight * (1 + .75 * Math.max(-.55, -(nx * light[0] + ny * light[1]))) * (1 + .12 * Math.sin(i * 1.3 + phase));
            out.push([point[0] + nx * w * .6, point[1] + ny * w * .6]);
            back.push([point[0] - nx * w * .4, point[1] - ny * w * .4]);
        });
        fill(pen, [out, back], color, 'evenodd');
    }
    // The outer shape of a set of points, for the shadow
    function hull(points) {
        const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        const half = list => { const r = []; list.forEach(p => { while (r.length > 1 && turn(r.at(-2), r.at(-1), p) <= 0) r.pop(); r.push(p); }); r.pop(); return r; };
        const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        return [...half(sorted), ...half(sorted.reverse())];
    }

    /* The sides of a letter: every edge that faces the vanishing point is pushed back towards it.
       Far ones come first, so that near ones cover them */
    function sides({ rings, deep }, point) {
        const back = p => [p[0] + (point[0] - p[0]) * deep, p[1] + (point[1] - p[1]) * deep], list = [];
        rings.forEach((ring, r) => {
            const hole = r > 0 && rings.filter((other, o) => o !== r && inside(ring[0], other)).length % 2 === 1;
            const sign = (area(ring) > 0) !== hole ? 1 : -1;
            ring.forEach((p, i) => {
                const q = ring[(i + 1) % ring.length], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2;
                if (((q[1] - p[1]) * (point[0] - x) - (q[0] - p[0]) * (point[1] - y)) * sign > 0) list.push({ p, q, shape: [p, q, back(q), back(p)], far: Math.hypot(point[0] - x, point[1] - y) });
            });
        });
        return { back, list: list.sort((a, b) => b.far - a.far) };
    }

    // One sheet for each layer of a letter, only as large as what is on it, so that the letters can move on their own
    let again = false;          // a date was there already, so its letters only jump
    function sheet(parent, name, box, scale, order) {
        const el = document.createElement('canvas'), [x, y, x2, y2] = [Math.floor(box[0]), Math.floor(box[1]), Math.ceil(box[2]), Math.ceil(box[3])];
        el.className = order < 0 ? name : `${name} ${again ? 'swap' : 'new'}`;
        el.width = Math.max(1, (x2 - x) * scale);
        el.height = Math.max(1, (y2 - y) * scale);
        el.style.cssText = `left:${x}px;top:${y}px;width:${x2 - x}px;height:${y2 - y}px;--i:${order}`;
        parent.append(el);
        const pen = el.getContext('2d');
        pen.scale(scale, scale);
        pen.translate(-x, -y);
        return pen;
    }
    const around = (points, room) => [Math.min(...points.map(p => p[0])) - room, Math.min(...points.map(p => p[1])) - room, Math.max(...points.map(p => p[0])) + room, Math.max(...points.map(p => p[1])) + room];

    /* Draws rows of letters. Each letter has `deep`, how far its sides run back, `ink`, the name of its color,
       `weight` of its line, and `order`, when it lands, or -1 if it stays where it is. `floor`: these cast a shadow.
       `apart`: each letter that lands is on sheets of its own, so that they can land one after another. Neighbors that stay
       share a sheet, and without `apart` all share three: fewer sheets are quicker while someone types */
    function draw(parent, letters, { point, color, unit, apart }) {
        // Read once, before anything is put on the page: after that, each question makes the browser work the page out again
        const css = getComputedStyle(parent), inks = Object.fromEntries(['--title-side', '--title-edge', '--title-halo', '--title-hatch', '--title-line', '--title-big', '--title-small'].map(name => [name, css.getPropertyValue(name).trim()]));
        const ink = name => inks[name], scale = Math.min(devicePixelRatio || 1, 3);
        const { from, shadow } = LIGHT[color] || LIGHT.sunday, side = ink('--title-side'), roll = dice(11);
        parent.replaceChildren();
        letters.forEach(item => Object.assign(item, sides(item, point)));

        /* Under all letters: their shadows on the street, a thin edge of a second color, and light paper round the faces.
           For new letters this shows when they have landed, so it is on a sheet of its own */
        const beneath = list => {
            if (!list.length) return;
            const shadows = list.filter(item => item.floor && item.letter !== ',').map(item => {
                const foot = Math.max(...item.rings[0].map(p => p[1])) - 3 * unit;
                return hull(item.rings[0]).map(p => { const tall = Math.max(0, foot - p[1]); return [p[0] + shadow[0] * tall, foot + shadow[1] * tall]; });
            });
            const pen = sheet(parent, 'under', around([...shadows, ...list.flatMap(item => [...item.rings, ...item.list.map(s => s.shape)])].flat(), 6 * unit), scale, list[0].order);
            shadows.forEach(shape => fill(pen, [hull(shape)], side));
            pen.lineJoin = 'round';
            trace(pen, list.flatMap(item => item.list.map(s => s.shape)));
            pen.lineWidth = 4.4 * unit; pen.strokeStyle = pen.fillStyle = ink('--title-edge'); pen.stroke(); pen.fill();
            trace(pen, list.flatMap(item => item.rings));
            pen.lineWidth = 7 * unit; pen.strokeStyle = ink('--title-halo'); pen.stroke();
        };
        beneath(letters.filter(item => item.order >= 0));
        beneath(letters.filter(item => item.order < 0));

        // Letters nearer the vanishing point stand in front of the sides of those further out
        const everything = letters.flatMap(item => [...item.rings, ...item.list.map(s => s.shape), ...(item.gap ? [item.gap] : [])]).flat();
        const shared = name => apart ? null : sheet(parent, name, around(everything, 6 * unit), scale, 0), allSides = shared('side');
        const byDistance = [...letters].sort((a, b) => (b.list[0]?.far || 0) - (a.list[0]?.far || 0));
        // Gives each letter its sheet. `room` is what one letter needs. The order in which they cover each other stays the same
        const sheets = (list, name, room, spare) => {
            const pens = new Map();
            for (let i = 0; i < list.length;) {
                let end = i + 1;
                if (list[i].order < 0) while (list[end]?.order < 0) end++;
                const group = list.slice(i, end), pen = sheet(parent, name, around(group.flatMap(room), spare * unit), scale, list[i].order);
                group.forEach(item => pens.set(item, pen));
                i = end;
            }
            return pens;
        };
        const ownSides = apart && sheets(byDistance, 'side', item => [...item.list.flatMap(s => s.shape), ...item.rings[0], ...(item.gap || [])], 2);
        byDistance.forEach(item => {
            const pen = allSides || ownSides.get(item);
            fill(pen, [...item.mouth, ...(item.gap ? [item.gap] : [])], side);
            pen.lineWidth = .6 * unit;
            item.list.forEach(({ p, q, shape }) => {
                fill(pen, [shape], side);
                pen.strokeStyle = side; pen.stroke();
                // thin strokes of paper that run back into the dark
                const long = Math.hypot(q[0] - p[0], q[1] - p[1]), count = Math.max(1, Math.round(long / unit / 4.2)), x = (q[0] - p[0]) / long * .55 * unit, y = (q[1] - p[1]) / long * .55 * unit;
                const lines = [];
                for (let i = 0; i < count; i++) {
                    const t = (i + .3 + .4 * roll()) / count, start = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], u = item.deep * (.35 + .55 * roll());
                    lines.push([[start[0] - x, start[1] - y], [start[0] + x, start[1] + y], [start[0] + (point[0] - start[0]) * u, start[1] + (point[1] - start[1]) * u]]);
                }
                fill(pen, lines, ink('--title-hatch'));
            });
        });
        // The faces: the color is printed a touch out of place under the brush line
        const allFaces = shared('face'), ownFaces = apart && sheets(letters, 'face', item => item.rings[0], 6);
        letters.forEach((item, i) => {
            const pen = allFaces || ownFaces.get(item);
            fill(pen, item.rings, ink('--title-halo'), 'evenodd');
            pen.save(); pen.translate(1.2 * unit, .8 * unit); fill(pen, item.rings, ink(item.ink), 'evenodd'); pen.restore();
            item.rings.forEach((ring, r) => brush(pen, ring, item.weight * unit, from, i * 7 + r + 3, ink('--title-line')));
        });
    }

    // Between an open letter and the next one it is always dark
    function closeGaps(letters) {
        letters.forEach((item, i) => {
            const next = letters[i + 1];
            if (!next || !'GC'.includes(item.letter)) return;
            const [, top, right, foot] = around(item.rings[0], 0), left = around(next.rings[0], 0)[0], tall = foot - top;
            if (left - right < tall * .2) item.gap = [[right - tall * .3, top + tall * .33], [left + tall * .08, top + tall * .33], [left + tall * .08, top + tall * .62], [right - tall * .3, top + tall * .62]];
        });
        return letters;
    }


    /* ---------- The date ---------- */

    let art, screen, hero, letters, wag, stats, notes, route, days, message, text, more, bootTitle, bootLetters, drawn, last = [], shown;

    const inView = el => el.offsetWidth > 0;
    // The size of the page's text next to the usual 16 pixels
    const pixel = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    // The place of an element in the big panel, without the page's own movements
    const spot = el => { const a = el.getBoundingClientRect(), b = hero.getBoundingClientRect(); return { left: a.left - b.left, top: a.top - b.top, right: a.right - b.left, bottom: a.bottom - b.top }; };

    /* Drawing the letters is the slowest part, so while someone types it waits until what was typed is on the screen.
       The next key takes the place of a drawing that has not been made yet */
    let frame = 0, timer = 0, awake = false;        // awake: the page has been painted once in this style
    const drop = () => { cancelAnimationFrame(frame); clearTimeout(timer); };

    function title(landing = false, later = false) {
        const answer = App.answer(), words = answer ? Calc.toLong(answer.rdd).toUpperCase() : '';
        if (!words || !inView(hero)) { drop(); letters.replaceChildren(); drawn = ''; last = []; art.set(hero, 'data-cut', null); art.set(screen, '--tall', null); return; }
        const [weekday, month, day, year] = words.split(' '), width = hero.clientWidth, height = hero.clientHeight, px = pixel();
        // On a phone the letters make their own height. On a desktop they fill what the signs, the notes and the dog leave free
        const single = innerWidth < 704, tail = spot(wag), s = (tail.right - tail.left) / 48 || px, head = spot(hero.querySelector('h2'));
        const facts = single ? [] : [...stats.children].map(spot);
        const signs = [...notes.children].filter(inView).map(spot);
        const foot = single ? 0 : Math.min(height - 72 * s, (signs.length ? Math.min(...signs.map(n => n.top)) : height) - 24 * s);
        const key = [words, width, height, foot, s, art.color(), devicePixelRatio, document.fonts.check('400 1em "Comic Title"'), ...facts.map(f => f.left | 0)].join();
        if (key === drawn && !landing) return;
        drawn = key;

        const left = single ? 13 * px : 24 * px, gap = 15, date = `${month} ${day}`;
        // The dog and the man are one picture. Its tail piece tells where that is and how large: s is one of its own pixels
        const pair = tail.left - 129 * s, dog = single ? width : pair - 4 * s, man = single ? width : pair + 158 * s;
        let big, small, base, yearSize, yearLeft, yearBase;
        if (single) {
            const room = width - left - 9 * px;
            big = Math.min(room / wide(date), 150 * px);
            small = Math.min(big * .66, room * .8 / wide(weekday));
        } else {
            // In a narrow window the signs stand under the first one, and the letters under them
            const top = Math.max(head.bottom, ...facts.filter(f => f.left < left).map(f => f.bottom)) + 13 * px;
            // The month may not run into signs that hang above it
            const signsFoot = Math.max(0, ...facts.filter(f => f.left < dog).map(f => f.bottom));
            big = Math.min((foot - top - gap * s) / 1.36, (dog - left) / wide(date), foot - signsFoot - 6 * px);
            // A long month is less tall, and the weekday takes the height it leaves
            small = Math.min(foot - top - gap * s - big, big * .66);
        }
        yearSize = big * (single ? .56 : Math.max(.42, Math.min(.62, 58 * s / big)));
        const monthRow = () => row(date, big, left, base, { jump: .012 });
        if (single) {
            base = head.bottom + 13 * px + small + big * 1.1;
        } else {
            base = foot;
            // Signs that hang lower than the top of the weekday end its line
            const weekdayTop = () => base - big - gap * s - small;
            const limit = () => Math.min(man, ...facts.filter(f => f.bottom > weekdayTop() - 4 * px).map(f => f.left)) - left - 26 * px;
            for (let i = 0; i < 40 && wide(weekday) * small > limit(); i++) small *= .97;
        }
        const months = monthRow();
        yearLeft = months.end - 2 * s; yearBase = base - big + yearSize;
        if (single) { yearLeft = left + 2 * px; yearBase = base + big * .2 + yearSize; }
        else {
            // The year goes up to the back of the man. Where it reaches the dog it stands over the dog's head
            yearSize = Math.min(yearSize, (man - yearLeft) / wide(year));
            const end = () => yearLeft + wide(year) * yearSize, head = height - 160 * s;
            const over = end() > dog - 6 * s;
            yearBase = Math.min(base - big + yearSize, over ? head : Infinity);
            // and under the signs, smaller if it has to be
            const under = Math.max(0, ...facts.filter(f => f.right > yearLeft && f.left < end()).map(f => f.bottom)) + 7 * px;
            if (yearBase - yearSize < under) yearSize = Math.min(yearSize, yearBase - under);
            // Too small to read there: it ends before the dog, next to the month
            const beside = Math.min((dog - 6 * s - yearLeft) / wide(year), big * .62, base - under);
            if (over && yearSize < big * .34 && beside > yearSize) { yearSize = beside; yearBase = Math.min(base, Math.max(base - big, under) + yearSize); }
        }
        const weekdays = row(weekday, small, left + 2 * px, base - big - (single ? big * .1 : gap * s), { jump: .02, comma: .22 }), years = row(year, yearSize, yearLeft, yearBase, { jump: .02 });
        const point = single ? [width * .56, base + big * .45] : [pair - 216 * s, height - 130 * s];      // where the street ends
        const unit = Math.max(.62 * px, big / 142);
        // Only letters that were not there before land. The others stay in sight
        const before = last;
        last = [weekday, date.replace(' ', ''), year];
        const set = (list, { first, line, ...more }) => list.map((item, i) => ({ ...item, ...more, order: before[line]?.[i] === item.letter ? -1 : first + i }));
        const all = [
            ...set(closeGaps(months.letters), { deep: .15, ink: '--title-big', weight: 3.4, floor: !single, line: 1, first: 3 }),
            ...set(years.letters, { deep: .09, ink: '--title-small', weight: 2.45, line: 2, first: 3 + months.letters.length }),
            ...set(weekdays.letters, { deep: .15, ink: '--title-small', weight: 2.45, line: 0, first: 0 })
        ];
        const go = () => { again = before.length > 0; draw(letters, all, { point, color: art.color(), unit, apart: landing }); };
        drop();
        if (later && awake) frame = requestAnimationFrame(() => { timer = setTimeout(go); }); else go();
        art.set(hero, 'data-cut', '');
        art.set(screen, '--tall', single ? `${Math.ceil(yearBase + big * .1)}px` : null);

        // The real words lie over the letters, unseen, so the date can still be selected and copied. Their place goes
        // through variables that only comic.css reads, because print shows these same words without that stylesheet
        const lay = (el, from, to, top, size) => {
            if (!el) return;
            const values = { '--from': `${from}px`, '--top': `${top}px`, '--size': `${size * 1.12}px` };
            for (const name in values) art.set(el, name, values[name]);
            art.set(el, '--fit', (to - from) / el.offsetWidth);
        };
        lay(hero.querySelector('.rdd-weekday'), left, weekdays.end, base - big - gap * s - small, small);
        lay(hero.querySelector('.rdd-date'), left, single ? months.end : years.end, base - big, big);
    }


    /* ---------- The day strip ---------- */

    // Many days go in two rows, or more on a phone, so that every number stays large enough to read. The first row is the short one
    function rows() {
        const cells = [...days.children], total = cells.length;
        if (!total || !inView(days)) return;
        const px = pixel(), desktop = innerWidth >= 960, wide = days.clientWidth;
        const lines = desktop ? (wide / px / total < 29 ? 2 : 1) : Math.ceil(total / Math.floor(wide / px / 24)), across = Math.ceil(total / lines), empty = lines * across - total;
        art.set(route, 'data-rows', lines > 1 ? 'more' : 'one');
        art.set(route, '--lines', lines);
        art.set(route, '--across', across);
        art.set(route, '--start', empty ? String(empty + 1) : null);
        // The drawing goes on from one row to the next. A low window has no room for it, so there the rows are numbers only
        const drawn = lines > 1 && (!desktop || innerHeight / px > 800 && innerWidth / px > 1250), row = '(var(--row) + var(--pic) + .125rem)';
        art.set(route, 'data-drive', drawn ? '' : null);
        art.set(route, '--drive', !drawn ? null : [`linear-gradient(var(--page) 0 0) 0 0 / ${empty / across * 100}% calc(var(--row) + var(--pic)) no-repeat`, 'var(--a-end) 100% 100% / 7.2rem var(--pic) no-repeat',
            ...Array.from({ length: lines }, (_, i) => `var(--a-strip) ${-i * wide}px calc(${i} * ${row} + var(--row)) / 68.2rem var(--pic) repeat-x`)].join());

        // The day an RDD was moved off, which the note names, is crossed out like the ones after it
        const moved = cells.findIndex(cell => cell.matches('.moved'));
        if (moved > 0) art.set(cells[moved - 1], 'data-off', '');
        // The first of a month says which one. The marked days have a label with their whole date
        const answer = App.answer(), due = cells.findIndex(cell => cell.matches('.due'));
        cells.forEach((cell, i) => {
            if (!answer || cell.textContent !== '1' || cell.matches('.pack, .load, .due')) return;
            art.set(cell, 'data-month', Calc.addDays(answer.rdd, i - due).toLocaleDateString('en-US', { month: 'short' }));
            art.set(cell, 'data-only', wide / across / px < 36 ? '' : null);
        });
        labels(cells, { px, desktop, lines, across, empty, wide });
    }

    /* "Pack" and "Pickup" stand over their days. Close together, the first one ends at its day and the other starts at its own.
       On a desktop with one row the page puts "Pickup" below the strip, and the drawing of a carton marks the pack day */
    function labels(cells, { px, desktop, lines, across, empty, wide }) {
        const pack = document.querySelector('#route-top span:not(.month)'), load = document.getElementById('route-load'), due = document.getElementById('route-rdd'), key = document.getElementById('route-key');
        const packed = cells.findIndex(cell => cell.matches('.pack')), far = pack && packed < 0, top = !desktop || lines > 1, gap = 10 * px;
        const at = i => ((i + empty) % across) / across * wide;
        art.set(route, 'data-far', far ? '' : null);
        art.set(route, 'data-labels', top ? 'top' : null);
        art.set(route, 'data-key', null);
        let from = 0;               // where the line below the strip is free
        if (top) {
            let loadAt = Math.min(at(cells.findIndex(cell => cell.matches('.load'))), wide - load.offsetWidth);
            if (pack && !far) {
                const long = pack.offsetWidth, cell = wide / across;
                let packAt = at(packed);
                if (packAt + long + gap > loadAt) packAt = Math.max(0, Math.min(packAt + cell, loadAt - gap) - long);
                loadAt = Math.max(loadAt, packAt + long + gap);
                art.set(route, '--pack-at', `${packAt}px`);
            }
            art.set(route, '--load-at', `${loadAt}px`);
            if (far && !desktop) art.set(route, '--first', `${pack.parentElement.offsetHeight + 3 * px}px`);
            if (far && desktop) { art.set(route, '--pack-at', '0px'); from = pack.offsetWidth + 20 * px; }
        } else {
            from = load.offsetLeft + load.offsetWidth + 20 * px;
            // A pack date long before pickup is not on the strip. Its words go left or right of the pickup label, or on a line of their own
            if (far) {
                const long = pack.offsetWidth + 20 * px, before = long < load.offsetLeft, line = !before && from + long > due.offsetLeft;
                if (line) art.set(route, 'data-far', 'line');
                art.set(route, '--pack-at', before || line ? '0px' : `${from}px`);
                if (!before && !line) from += long;
            }
        }
        // What the kinds of days mean: between the labels, or on a phone on lines of its own
        [...key.children].forEach(item => { const text = item.textContent; if (text.includes(' (')) art.set(item, 'data-short', text.split(' (')[0]); });
        art.set(route, 'data-key', '');
        if (!desktop) return;
        const free = due.offsetLeft - 20 * px - from;
        if (key.offsetWidth > free) {
            // Or left of the pickup label, when the slip isn't there
            const left = !top && route.style.getPropertyValue('--pack-at') !== '0px' && key.offsetWidth + 20 * px < load.offsetLeft;
            if (left) art.set(route, '--key-at', '0px');
            else art.set(route, 'data-key', null);
        } else art.set(route, '--key-at', `${Math.floor(from + (free - key.offsetWidth) * (top ? 0 : .5))}px`);
    }


    /* ---------- The message ---------- */

    // Full size, then the lines closer together, then two smaller hands, then an arrow that points to the rest
    function speak() {
        const long = () => innerWidth >= 960 && text.scrollHeight > text.clientHeight + 2;
        art.set(text, 'data-long', null);
        for (const size of ['close', 'little', 'some', 'lot', 'more']) if (long()) art.set(text, 'data-long', size);
        more.hidden = text.dataset.long !== 'more';
        turnArrow();
    }
    // The balloon's tail ends at the mover's mouth, 268 of his own pixels above the ground
    function point() {
        const s = wag.offsetWidth / 48;
        art.set(message, '--tail', innerWidth < 960 || !s ? null : `${Math.max(16 * pixel(), hero.clientHeight - 268 * s - spot(message).top - 40 * pixel()).toFixed(1)}px`);
    }
    const turnArrow = () => { more.dataset.end = text.scrollTop + text.clientHeight > text.scrollHeight - 4; };


    /* ---------- The start-up title ---------- */

    // The page's name as a cover title, landing letter by letter
    function cover() {
        if (!inView(bootTitle) || bootLetters.childElementCount) return;
        const width = bootTitle.clientWidth, px = pixel(), big = Math.min((width - 40 * px) / wide('CALCULATOR'), 150 * px, innerWidth < 960 ? 1e4 : (bootTitle.closest('.boot-sequence').clientHeight - 200 * px) / 2), small = big * .72;
        const first = row('RDD', small, 14 * px, small + 14 * px, { jump: .02 }), second = row('CALCULATOR', big, 12 * px, small + big + 26 * px, { jump: .012 });
        const point = [width * .62, small + big * .55], set = (list, more) => list.map((item, i) => ({ ...item, ...more, deep: .13, order: more.first + i }));
        again = false;
        draw(bootLetters, [...set(closeGaps(second.letters), { ink: '--title-big', weight: 3.4, floor: true, first: 3 }), ...set(first.letters, { ink: '--title-small', weight: 2.8, first: 0 })], { point, color: art.color(), unit: big / 142, apart: art.moving() });
        art.set(bootTitle, 'data-cut', '');
        art.set(bootTitle, 'height', `${small + big * 1.3 + 30 * px}px`);
    }


    function settle(landing, later) {
        rows();
        title(landing === true, later === true);
        speak();
        point();
        // When the page is taller than the window, the message keys stay in view on their own strip of paper
        const root = document.documentElement;
        if (root.dataset.tall === 'true') art.set(root, 'data-tall', null);
        art.set(root, 'data-tall', innerWidth >= 960 && root.scrollHeight > innerHeight + 1 ? 'true' : null);
    }

    Art.style('comic', {
        enter(kit) {
            art = kit;
            awake = false;
            requestAnimationFrame(() => setTimeout(() => { awake = true; }));
            const $ = id => document.getElementById(id);
            screen = document.querySelector('.screen');
            hero = screen.querySelector('.hero');
            [stats, notes, route, days, text] = ['stats', 'notes', 'route', 'route-days', 'message-text'].map($);
            message = screen.querySelector('.message');
            bootTitle = document.querySelector('[data-for="artbox"] .boot-title');
            drawn = shown = '';
            letters = art.add(hero, 'div', 'letters');
            bootLetters = art.add(bootTitle, 'div', 'letters');
            wag = art.add(hero, 'div', 'wag');
            wag.append(document.createElement('i'));
            more = art.add(message, 'i', 'more');
            art.watch(hero, settle);
            art.watch(text, speak);
            art.watch(bootTitle, cover);
            art.on(text, 'scroll', turnArrow, { passive: true });
            // Another message can be longer or shorter
            const words = new MutationObserver(speak);
            words.observe(text, { childList: true });
            art.undo(() => words.disconnect());
            document.fonts.ready.then(() => { if (drawn !== undefined) settle(); });
        },
        /* A new date slams in, letter by letter. The same date again, such as Enter pressed twice, leaves it alone */
        date(answer, fresh) {
            const words = answer ? Calc.toLong(answer.rdd) : '';
            if (words === shown) return settle(false, true);
            const landing = Boolean(words && (fresh || shown) && art.moving());
            shown = words;
            screen.classList.toggle('arrive', landing);
            settle(landing, true);
        },
        look() { settle(); },
        leave() {
            drop();
            drawn = shown = undefined;
            last = [];
            screen.classList.remove('arrive');
        }
    });

    /* The letters, drawn from the outlines of Francois One (open licence) and inked again by hand, two drawings of each.
       Width, first drawing, second drawing and, for open letters, the dark between their arms. Every outline is
       a starting point and then steps, in fifths of a hundredth of the letter's height */
    const LETTERS = {
        '0': [68.9, '13 278 2 53 2 25 3 25 5 22 7 20 7 19 10 19 13 18 15 16 14 12 15 8 19 7 21 4 22 0 25-2 20-4 18-7 19-10 15-12 12-15 11-17 9-18 14-40 11-44 6-26 5-39 1-13 1-26-1-27-2-25-3-25-9-50-10-45-7-22-8-20-10-17-13-16-14-12-15-9-20-8-22-4-23-1-24 3-21 5-16 7-16 9-18 15-13 14-12 15-11 20-10 22-7 22-6 22-5 25-3 24-2 25|144 400-2-6-4-16-2-12-1-25 2-152 2-39 5-29 4-14 4-9 4-5 6-5 6-2 7 0 7 1 4 3 3 4 4 5 6 18 5 28 5 37 3 46 1 37-3 37-3 33-5 27-6 22-6 14-4 5-6 5-8 3-5 1-6 0-8-3-6-4', '16 277 3 53 3 24 4 23 5 22 7 20 8 20 10 19 13 19 16 17 15 12 16 9 18 7 20 4 21 0 24-2 18-5 19-7 18-10 15-13 13-16 10-17 8-19 13-40 11-42 4-25 3-25 2-26 0-15-2-40-3-26-4-25-9-46-11-45-7-23-9-21-10-17-13-15-16-12-19-9-18-6-20-2-24-1-19 2-18 4-19 8-16 8-15 12-14 14-13 19-10 19-9 21-7 21-6 23-4 23-3 23-1 24 0 26|147 402-3-6-4-17-4-35-3-155 1-37 4-28 4-14 4-10 4-6 6-5 8-3 7 0 5 1 5 2 4 3 4 6 4 8 4 13 6 27 7 50 4 51 1 39-2 36-4 29-5 24-5 18-7 11-4 5-7 4-5 2-11 0-5-1-4-2-6-5'],
        '1': [56.3, '51-14-5 1-6 3-3 4-2 6 0 43-1 43 2 5 2 4 4 4 4 2 5 0 35 0 3 1 1 2-2 52-2 50 3 94 0 50-2 4-1 1-3 1-35-8-5 0-7 2-5 5-3 5-1 6-4 70 1 6 2 4 3 4 21 14 42 25 46 26 8 1 46-1 4-1 5-2 3-4 3-4 1-6 1-49 5-99 0-51-3-96 1-50 3-51 2-4 3-1 37 1 4-1 8-3 4-6 2-7 0-22-2-39-2-24-3-5-4-5-5-3-6-1-65 0-93 3', '54-19-7 2-5 3-4 5-3 6-4 89 1 4 2 4 4 4 5 2 5 0 37-1 2 1 2 3 4 123-1 50-4 71-2 3-4 2-35-6-6-1-8 3-6 6-2 5-1 4-1 47 2 28 3 6 4 5 44 26 64 40 8 2 46 1 6 0 6-3 3-3 3-5 1-5-3-76 0-50 4-96 1-51-3-123 2-3 3-2 42 1 6-2 5-6 2-4 1-5 0-84 0-5-2-4-4-5-5-3-5-1-116-4-43 1'],
        '2': [64.6, '18 71 0 6 2 4 15 22 22 28 58 67 22 30 17 27 13 28 14 37 6 25 2 16 1 16-1 7-3 10-5 10-3 4-6 4-7 1-6 0-7-2-6-4-7-6-10-16-8-17-5-23-3-7-4-4-5-2-6-1-6 1-39 11-37 12-5 2-4 4-3 6-1 9 7 26 7 19 9 18 10 17 7 9 13 15 8 8 16 13 16 11 11 6 18 7 11 3 19 3 11 0 19-1 11-1 18-5 11-5 9-4 17-10 17-14 7-8 12-14 12-19 8-19 5-18 2-12 2-29 0-19-1-19-3-19-4-19-6-20-8-20-9-20-12-18-13-18-28-35-45-52-1-2 0-2 1-3 3-2 110-4 6-1 5-4 5-6 1-8-3-85-1-7-3-4-3-2-4-2-5-1-73 2-45 1-116-4-23 0-5 0-5 2-4 4-3 4-2 5', '16 71 2 8 6 9 33 42 47 57 24 30 19 27 11 18 14 28 8 19 7 18 6 26 3 25-1 7-2 10-5 10-4 4-7 4-7 1-8 0-7-3-7-3-7-7-12-16-9-18-3-13-2-11-3-6-4-3-4-3-5-1-5 1-73 26-5 3-4 4-3 7 0 7 6 18 11 26 9 16 10 17 20 24 14 13 14 11 10 7 16 8 11 4 20 5 11 1 22 1 20-2 10-2 11-3 17-7 17-12 14-11 7-8 12-16 9-16 5-10 6-19 4-18 1-10 0-22-1-19-2-18-3-20-5-19-6-20-8-20-10-19-10-18-25-34-29-37-34-38-1-2 0-2 1-3 4-2 43 0 63-2 6-1 5-4 5-6 1-8-4-43-2-41-2-5-2-4-3-2-4-2-5-1-68 2-46-1-94-3-44 0-5 1-4 2-4 3-3 4-2 5-2 50', '231 161 0-22 3-11 8-13 17-10 0-7-82 0-1 6 48 57|164 279-4 25-11 16-17 9-20 1-3 5 13 40 9 18 16 17 19 7 11-2 10-7 9-17 3-16-4-34-8-27-17-34'],
        '3': [64.6, '0 93-1 5 1 4 2 5 4 3 66 34 7 2 7-2 5-4 8-18 6-11 6-8 7-6 11-6 8-3 14-2 9 0 6 2 6 4 6 5 3 3 4 8 1 6 3 19 0 18-3 18-4 12-7 9-4 4-11 6-15 5-18 3-22 2-5 1-3 2-3 4-2 4-1 5 1 66 1 6 4 5 5 3 22 1 14 3 7 2 6 3 11 6 9 9 3 5 5 12 2 16 0 9-1 10-5 13-7 10-6 5-6 3-7 3-7 1-7-1-6-1-6-3-6-4-8-8-6-11-5-12-3-5-7-3-8 0-65 40-4 3-4 7 0 6 1 5 6 13 7 11 13 19 8 10 9 8 9 8 18 10 10 5 11 4 11 3 22 3 13 1 22-1 18-2 10-3 17-5 16-8 14-8 13-11 7-7 11-14 9-16 7-16 4-12 4-20 2-22 0-23-3-21-3-12-7-17-6-10-11-15-7-8-9-8-2-3 2-4 10-8 8-9 13-17 5-10 5-10 4-11 5-23 2-13 2-25 0-13-2-21-2-12-5-18-9-21-10-16-6-8-13-14-15-13-17-10-19-7-9-2-19-3-22 0-27 3-14 3-12 4-13 4-22 12-20 15-18 18-8 10-8 11-7 13-6 12', '-3 90-1 6 1 5 3 5 4 4 68 34 7 2 8-1 6-4 3-5 8-21 6-9 9-9 10-6 8-2 8-1 9 0 7 1 6 4 6 4 7 11 6 16 3 22 0 20-2 8-4 11-3 5-7 6-10 5-7 2-8 2-17 2-25 0-6 2-5 3-3 4-1 6-3 65 1 4 1 5 4 4 3 3 7 2 19 2 15 4 6 3 11 7 10 9 7 10 3 6 2 7 3 15 0 10 0 10-2 8-2 6-7 8-5 3-6 3-10 1-12-3-13-7-9-8-5-7-8-15-4-5-7-4-7-1-7 2-40 24-21 13-2 3-2 4-2 4 0 5 2 6 13 22 13 18 9 10 16 15 9 7 11 7 20 9 13 5 22 5 14 2 21 0 16-2 10-2 16-6 16-8 16-10 8-6 14-13 11-15 10-16 5-9 6-18 2-11 1-20 0-23-4-23-6-21-7-19-7-10-12-16-15-13-2-4 2-3 11-10 16-15 13-18 6-11 5-11 3-11 3-12 2-12 0-14 0-14-2-23-3-13-6-20-9-21-11-17-12-14-7-7-16-13-8-5-15-8-19-7-17-4-9-2-21-1-28 1-27 4-24 8-12 6-11 6-13 9-9 8-9 10-7 9-6 12-6 14-4 13', '84 361-1 6 15 7 16 29 22 13 15 1 13-4 12-10 7-14 1-24-8-29-13-15-24-13-44-5-1 4 6 19-1 12-6 14'],
        '4': [64.6, '156 102-1 3-4 2-87 4-47 0-5 1-3 2-5 5-2 6 1 27-1 51 0 5 31 66 65 127 54 106 5 4 6 2 98 1 6-3 3-3 2-4 1-26 1-46-3-118 1-45 3-46 1-4 4-1 40 1 7-4 4-5 1-4 0-4-3-52-4-27-3-7-3-2-4-2-5-1-29-1-3-1-2-3-2-60 0-41-1-5-3-4-3-4-5-2-44-6-48-5-8 3-3 2-3 4-2 7 0 22 1 43|115 224 0-2 1-3 2-2 2-1 30-1 3 1 1 2 1 3-3 60-1 2-2 2-5 1-3-3', '157 101-1 4-4 2-90 3-45 1-4 1-5 2-5 5-3 8 0 27-3 48 1 5 20 46 21 44 23 43 36 60 11 21 20 42 19 44 2 4 5 4 6 2 46 1 47 2 5-1 6-2 4-4 3-5 2-6 3-71 0-45-3-92 1-24 2-47 2-3 3-2 39 1 7-4 6-6 2-4 0-5-2-48-3-27-2-5-2-3-4-3-4-2-5-1-28-1-3-1-2-2-1-3-2-103-2-6-4-4-5-3-6-2-88-10-8 1-6 4-4 6-1 6 1 43|121 224 0-5 1-2 3-1 23-1 2 0 2 2 1 3-2 50-1 2-2 2-4 1-3-3'],
        '5': [64.6, '14 109 0 5 2 6 3 5 4 3 46 18 25 9 8 0 7-2 5-5 2-5 4-12 4-10 8-14 8-9 7-6 8-4 8-2 10 0 7 1 6 4 4 4 5 8 8 18 4 19 0 22-2 13-4 13-5 11-6 9-4 4-8 6-8 3-6 1-11 0-8-1-7-3-8-5-15-18-5-2-5 0-6 1-64 23-5 3-4 5-1 7 3 27 17 122 5 48 4 76 1 4 2 4 3 3 3 2 7 2 122-4 47 0 50 2 5-1 5-2 4-6 2-3 0-5-5-81-1-5-3-4-6-5-7-2-49-1-70 1-3-1-2-2-1-1-10-63 1-4 4-2 29 3 16 0 10-1 17-5 17-7 16-10 15-14 7-7 11-15 11-19 12-29 6-21 4-20 1-11 1-24-2-23-3-12-6-24-10-23-13-22-14-19-17-17-18-14-19-12-19-7-20-5-21-1-14 1-13 2-13 4-13 4-23 11-12 7-11 8-11 11-8 9-8 11-7 14-5 12-5 13', '16 107 0 6 2 5 3 4 4 4 70 29 8 1 8-3 6-5 2-5 3-13 4-10 8-13 7-8 7-6 8-3 13-3 8 1 7 2 7 5 3 4 6 9 8 17 3 20 0 15 0 8-3 13-5 12-6 11-4 5-7 6-8 5-11 3-7 0-7 0-7-2-8-4-4-4-15-18-5-2-6-1-6 1-62 23-6 5-4 6-1 8 3 74 4 47 10 75 2 25 3 50 1 5 2 3 5 5 8 2 146-5 71 2 5-1 5-2 3-3 2-3 2-4 0-5-2-39-4-41-2-6-3-4-6-5-7-2-47-2-72 2-2-1-3-1-1-3-9-60 1-4 4-2 29 2 18 0 11-2 18-4 17-8 8-5 14-10 15-14 7-8 11-15 12-20 9-19 3-11 6-22 3-23 0-24-3-24-3-12-7-22-10-23-11-19-7-11-13-19-15-16-17-13-9-6-10-4-19-6-21-3-26 1-13 2-13 3-15 5-13 6-12 7-11 7-11 9-10 8-9 11-10 12-7 12-6 12-5 14-4 14', '48 138 12 20 3 15-5 20-11 13 1 6 5 1 50-18 15 0-5-23 3-19-2-4-18 2-43-17|255 403-21-17-8-17 0-20 12-19-3-5-39 8-49-5-5 2 11 77 98 1'],
        '6': [64.6, '18 256 4 36 7 53 6 35 7 31 11 29 6 13 7 12 7 10 10 12 9 9 10 8 10 6 12 5 14 5 13 3 14 1 12 0 12-1 12-2 11-3 11-4 9-5 9-6 10-9 8-8 13-17 6-12 6-12 9-25 7-29 0-6-2-7-4-5-6-3-64-18-4 0-4 0-7 4-5 6-9 31-2 6-5 7-4 5-4 2-4 1-7-1-6-4-6-7-6-15-5-20-3-25-1-25 0-3 2-1 4-2 15 4 16 3 12 1 14-1 17-3 17-6 15-9 12-9 7-7 10-12 5-8 8-14 3-9 6-17 2-11 3-18 2-20 0-36-2-22-2-11-6-23-7-20-5-10-12-20-12-16-9-8-15-14-9-6-10-5-10-4-11-3-11-2-22-1-22 2-21 6-15 7-15 9-14 14-13 16-10 16-8 17-15 39-6 22-6 22-3 22-3 24-1 25|140 203-2-2-1-2 0-21 0-16 2-23 6-26 4-12 5-8 3-3 4-3 4-1 7-1 4 1 6 3 4 6 4 10 4 17 1 13 0 21-2 14-2 11-4 10-4 8-4 4-5 3-7 2-9 0-9-1', '18 257 1 37 4 33 7 33 9 32 13 31 14 27 16 23 16 19 10 9 10 6 14 7 12 5 12 4 14 2 12 1 13 0 12-1 11-2 10-4 13-6 9-6 9-7 7-8 7-8 6-11 6-11 6-13 6-27 3-16 1-17-1-5-2-4-4-5-5-2-67-18-5-1-4 0-7 4-4 5-6 31-1 5-4 7-4 5-4 2-3 0-8-2-6-4-7-8-7-15-7-20-4-24-3-24 1-2 1-2 5-1 15 5 16 3 12 2 15 0 16-2 8-2 17-7 8-4 12-10 7-7 12-13 9-15 5-9 4-9 7-18 3-11 3-19 1-11 0-20-2-24-2-11-5-21-13-31-16-30-12-17-7-10-14-15-8-7-9-6-10-7-10-4-11-4-10-3-12-2-12 0-18 0-21 4-18 7-16 11-14 13-13 17-10 18-8 19-6 20-5 19-4 22-6 43-3 48|144 200-2-2-1-3-1-36 1-32 2-16 3-11 2-4 4-6 6-3 10 0 7 3 5 4 5 8 6 16 5 19 1 13 0 14-2 12-3 10-4 9-4 6-5 3-9 2-7 0-9-2', '275 365-13-14-7-14 0-16 6-18-3-4-30 13-25 6-30-2-30-9-5 3 2 34 9 44 7 15 13 12 13 1 10-7 6-14 7-28 5-7 10-2 50 12|141 205 18 6 17-2 10-9 8-17 4-25-2-34-10-28-13-11-11-1-8 3-7 9-6 17-5 61 1 26'],
        '7': [64.6, '162 396 0 3-1 2-2 2-2 1-50 0-70-2-6 1-3 3-4 5-1 7 5 44 3 41 1 5 3 4 5 4 6 1 44 2 46 0 115-4 46 0 7-2 5-4 3-4 1-6-1-46-1-27-30-62-12-27-14-40-12-41-34-136-5-24-4-24-3-24-1-24 0-25-1-7-3-3-2-3-4-1-4-1-54 1-54 0-5 2-4 3-3 5-1 6 2 26 2 26 4 25 5 24 46 185 9 27 9 26', '158 397 0 3-1 2-2 2-2 0-120-4-6 1-5 3-2 3-2 4-1 7 10 83 2 5 2 3 6 4 6 2 92 4 45 0 47-1 69-2 7-2 5-5 3-4 0-5-3-75-26-59-19-53-18-55-26-84-8-26-5-25-5-25-2-24-1-24 0-49-1-6-5-6-3-2-5-1-103-3-5 1-4 4-3 5-1 6 2 52 3 25 3 24 5 25 13 50 20 69 25 96'],
        '8': [64.6, '71 252 2 4-1 4-14 15-7 8-11 16-5 9-4 9-6 17-5 21-1 19 1 10 3 22 2 9 7 18 5 10 11 18 11 14 8 8 13 12 9 7 15 9 9 4 9 3 17 4 10 1 20 1 18-1 17-3 10-2 16-6 15-7 8-6 12-10 6-7 10-14 8-14 5-16 2-10 3-16 0-18-1-20-2-11-4-17-4-11-7-17-5-9-11-16-13-16-1-4 2-3 15-13 15-15 12-15 5-9 8-18 3-11 3-21 0-12-1-24-3-24-6-23-7-21-10-20-11-17-14-15-15-12-10-6-17-9-11-4-20-5-12-2-20-1-11 0-17 3-10 2-18 6-16 8-16 9-16 12-8 7-13 14-6 8-6 10-5 10-7 19-3 11-1 12-1 22 3 25 2 11 7 20 11 20 6 10 14 16 14 15|124 110 3-10 4-5 4-5 5-3 7-2 9-1 13 1 10 4 7 6 5 9 4 15 0 19-2 12-4 10-6 10-7 9-9 8-13 9-4-1-6-5-6-7-5-8-4-10-3-10-2-10-1-12 0-13|132 378 2-13 6-12 9-12 8-8 4-3 4-1 7 6 7 7 5 8 4 7 3 7 1 8 1 9-1 11-2 5-3 5-3 4-5 3-5 2-7 1-7 0-7-1-6-2-4-3-6-6-3-4-2-6', '70 256 2 3-1 4-15 15-11 14-6 9-8 15-4 9-6 17-3 20-1 20 0 12 2 11 4 19 8 22 5 9 11 16 14 16 13 11 10 6 15 8 9 4 17 5 10 2 17 2 11 0 18-2 18-3 17-5 15-6 9-5 13-9 12-11 7-7 9-14 7-16 3-9 4-19 3-19 1-19-1-11-2-19-3-10-6-16-10-18-11-15-13-13-1-3 0-2 2-3 15-12 14-15 12-16 6-10 7-19 3-12 4-23 1-23-1-23-3-22-5-21-8-19-10-19-13-16-8-9-16-13-10-7-18-9-11-4-20-5-11-2-20 0-11 0-17 3-10 3-17 6-17 8-16 10-9 7-15 12-8 8-12 16-6 10-9 17-4 11-5 19-2 23 0 11 3 22 3 11 4 12 9 20 7 11 7 10 14 16|128 110 4-9 3-5 4-4 6-3 6-2 9-1 12 0 10 4 7 6 4 8 2 14-1 17-2 12-4 10-6 10-7 10-9 9-13 9-4 0-5-5-5-8-5-9-4-10-3-9-1-11-1-11 1-13|132 377 3-14 6-11 9-12 12-11 4 0 6 5 6 6 5 7 3 8 3 7 1 8 0 9-1 11-3 6-3 6-5 5-5 3-9 2-8 0-9-2-7-4-5-5-2-6-2-10'],
        '9': [64.6, '109 143 5 1 6-1 5-3 3-4 2-5 6-30 3-6 4-4 3-2 4-1 6 0 4 1 6 4 3 4 6 10 3 8 4 20 2 11 3 26 0 6-2 3-3 1-23-8-10-2-10-1-18 1-12 2-17 6-15 10-15 13-13 15-12 17-9 19-10 28-5 19-2 20 0 21 2 23 5 23 6 22 4 12 8 20 6 11 11 17 8 9 7 8 15 12 10 7 17 9 12 5 18 5 23 2 18 0 18-3 18-7 17-9 15-12 13-15 13-20 9-20 7-22 6-22 4-21 3-22 3-23 3-46 2-45-1-39-4-37-3-17-4-16-5-16-6-15-13-26-16-26-16-22-9-10-10-10-11-9-10-7-11-6-11-5-11-4-12-2-12-1-12 0-12 1-10 3-10 3-14 7-9 6-9 7-9 10-8 9-8 13-5 11-5 12-8 26-2 15-2 16 2 8 5 5 7 3|149 293 8-4 10 0 6 1 7 3 4 3 2 3 0 52-1 19-2 16-3 13-2 6-4 5-6 3-6 0-4-2-4-4-4-6-5-11-4-13-4-20-2-20 2-18 4-15 4-7', '107 143 5 0 5-1 5-3 2-3 2-5 6-33 3-6 3-6 4-2 5-1 7 0 5 2 6 3 4 5 6 11 3 9 8 33 4 26 0 10-2 3-4 0-22-7-11-2-10-2-14 0-17 3-15 7-15 10-14 13-12 13-12 17-13 25-7 19-5 20-4 21 0 22 1 24 5 23 3 12 8 20 9 20 6 10 12 15 13 15 8 8 14 11 10 6 16 7 21 6 20 2 20 0 21-4 18-6 16-9 17-14 12-14 9-15 8-19 7-21 5-21 7-44 7-72 3-43-1-37-1-18-3-19-8-34-10-32-12-29-6-13-14-22-9-11-8-10-18-16-10-7-12-6-11-5-12-4-13-2-12-1-12 0-12 1-10 3-13 5-9 5-9 6-9 8-8 8-8 10-7 10-6 11-6 11-5 14-6 27-1 19 2 7 5 5 5 2|146 288 3-2 6-2 12-1 7 2 8 3 5 3 1 3-1 57-1 20-3 17-3 13-3 5-4 6-4 2-4 1-7-1-4-1-5-4-3-3-5-9-5-12-4-20-2-14 0-15 2-20 5-16 5-8', '51 135 13 14 6 14 1 15-5 17 4 4 29-16 26-6 30 2 30 9 5-4-10-70-9-20-11-9-15-1-9 8-6 11-7 32-6 7-9 1-51-12|189 290-20-6-15 2-11 9-8 18-3 26 2 35 9 30 14 12 10 1 8-4 9-18 8-55 0-45'],
        A: [68.4, '88 500 2 5 3 5 4 3 6 1 88 1 45 1 5-1 3-2 3-3 3-3 11-54 22-92 8-46 10-73 4-23 11-46 17-69 10-48 8-51-1-5-2-4-3-4-5-3-7-2-73-5-25-2-7 2-5 5-3 6-8 69-3 23-2 3-4 2-76 3-3-1-2-3-9-46-10-45-2-6-4-4-4-2-5-1-40-1-43-1-5 1-3 1-3 3-3 3-1 5 0 5 12 49 5 25 25 140 28 121 9 46|142 210 1-4 4-3 28-1 3 1 2 3-12 84-2 2-2 2-5 0-2-4-8-41', '65 378 29 125 3 4 3 3 5 2 47 4 45 1 44 1 5-2 4-2 3-2 2-4 2-4 3-24 10-73 8-48 27-116 9-49 15-94 10-46 12-49 0-6-2-5-3-4-4-3-8-2-50-2-47-1-4 1-5 2-5 5-3 7-17 93-2 2-2 1-26 1-51-1-2 0-2-2-5-24-11-70-2-7-6-5-7-2-80-3-5 1-4 2-4 4-2 4-2 5 0 5 12 72 5 23 18 69 11 49 9 48 11 69|147 213 1-5 4-2 27 0 3 2 2 3-7 42-8 38-1 3-3 1-5 0-2-4-5-38'],
        B: [68.3, '175 517 21-3 17-3 16-5 18-6 13-5 13-8 13-9 12-11 8-11 6-10 6-13 5-16 3-15 1-14 0-27-1-20-4-18-5-18-8-15-8-13-6-7-1-3 2-4 10-9 8-7 10-13 6-11 6-19 4-23 1-27 0-16-6-35-11-32-19-28-27-23-32-18-37-12-41-5-127-1-5 0-4 2-4 4-3 4-2 6-2 76 1 49 5 102 0 25-3 98 0 25 2 52 5 78 2 5 3 4 6 4 5 1 64 1 43-2|156 205-5-105 2-2 2-2 3 0 16 2 12 4 9 5 4 4 7 9 5 10 3 10 1 11 0 17-2 13-2 6-4 6-6 5-9 4-12 4-14 2-7 0|157 405-4-2-2-4-1-40 2-40 1-2 2-2 8 0 13 0 14 4 6 3 3 3 3 7 2 5 1 13 0 16-1 6-2 10-2 4-3 5-10 6-15 6', '174 520 22-3 17-4 16-4 17-7 15-7 13-9 11-9 9-10 10-13 7-12 6-13 5-15 3-14 2-13 1-25-1-20-3-17-6-18-8-16-5-8-10-13-1-4 2-3 10-10 6-7 10-15 6-10 6-19 4-23 1-24 0-16-4-34-11-33-18-30-26-25-32-18-37-11-42-5-78 0-49-1-4 0-5 2-4 4-3 4-1 5-3 105 1 48 4 75 2 52-1 25-2 73 0 49 2 52 2 30 2 5 5 5 4 3 6 2 63 1 43-1|151 152 0-50 2-2 2-1 3 0 17 2 12 3 5 3 7 7 9 13 4 10 2 9 1 14-2 15-1 6-4 8-4 4-8 5-17 6-15 2-7 0-3-3|156 403-4-1-1-4 2-77 2-2 3-2 14 0 12 2 13 4 4 3 3 4 2 9 1 6 0 21-2 11-2 5-5 7-10 7-16 5'],
        C: [64.7, '8 262 2 33 7 47 10 43 7 28 11 26 12 23 7 11 8 11 10 10 9 8 11 7 15 7 12 4 14 3 14 2 15 1 22-2 10-2 10-4 9-3 10-6 8-6 15-13 15-17 13-19 12-21 10-22 7-21 5-23 2-23 0-12-2-7-6-6-4-2-4-2-88-8-4 0-4 2-5 4-3 7-1 25-2 16-4 17-5 16-5 9-5 5-3 2-5 0-7-1-5-4-7-11-3-9-5-21-7-40-3-31-2-35-1-21 1-20 3-35 5-30 7-27 3-11 8-16 4-5 5-4 7-3 9-1 5 2 4 5 5 8 4 14 4 16 2 18 2 33 2 5 5 5 5 2 5 1 77-5 4-1 4-2 3-3 3-3 2-8 0-23-1-12-3-24-6-24-8-23-11-21-13-19-15-16-18-16-17-10-10-4-11-4-11-3-12-1-12-1-24 2-21 5-17 7-16 9-15 13-13 16-11 21-8 19-8 23-14 46-6 24-4 24-4 26-1 27', '10 264 4 45 6 45 6 31 8 29 10 26 6 13 7 11 8 11 8 9 9 9 11 8 11 6 15 7 12 4 14 3 14 2 15 1 22-2 10-2 11-3 9-3 9-5 8-5 15-13 13-16 13-18 11-20 9-23 8-25 5-24 3-24 0-12-1-5-5-7-4-2-4-1-46-3-42-5-5 1-4 1-5 4-3 6-2 26-2 16-7 26-5 14-6 8-4 3-7 2-7-2-5-5-7-12-2-9-5-23-4-27-4-43-2-32-1-41 0-19 3-35 3-16 6-27 4-11 4-8 4-7 4-4 4-4 9-3 8 0 5 2 5 4 4 8 4 13 3 16 3 19 3 35 3 6 5 5 5 2 5 0 75-6 4-1 4-2 5-5 2-5 1-4-1-38-4-24-5-22-7-21-10-19-12-18-16-18-15-14-9-6-10-6-10-5-11-4-11-2-12-2-12-1-24 1-21 5-19 8-15 10-14 13-14 18-11 18-8 18-9 22-8 21-7 23-5 25-4 26-1 14-2 14 0 27', '198 310-22 5-15-4-12-8-11-16-8 2 4 50 6 39 10 27 13 11 9 0 8-5 11-22 11-74|137 206 14-18 18-9 19 1 18 8 5-3-11-72-7-19-11-9-12-1-9 4-9 10-7 16-9 38-5 50'],
        D: [68.7, '137 515 25-2 23-3 22-5 20-8 18-9 16-12 14-14 12-17 10-17 9-19 7-20 7-24 6-24 6-28 4-31 2-33-1-34-4-31-7-30-9-30-10-30-12-26-14-24-9-12-8-10-10-9-11-9-13-7-13-6-14-4-14-3-14-1-17-1-111 5-6 1-3 3-3 4-2 4-4 79 0 51 3 97-2 51-4 77 0 24 0 24 3 104 2 5 3 3 3 3 5 2|148 99 1-4 4-2 10 2 8 2 7 4 6 5 5 5 5 8 5 9 8 20 7 23 4 26 1 29-1 35-3 32-6 38-6 23-10 19-7 11-5 5-4 4-10 6-6 2-11 2-3-1-2-4 0-44 6-119-1-45', '138 519 24 0 22-2 19-5 20-7 19-10 19-13 16-15 14-17 13-20 9-21 8-25 6-24 4-24 4-27 3-30 3-50-1-34-3-33-7-29-5-15-11-27-14-24-17-23-11-12-9-9-11-8-12-9-14-7-13-6-13-4-12-3-15-3-16-1-67-3-49 0-6 3-5 4-4 5-1 7-1 52 3 97-1 51-5 101 1 48 2 76 0 26-1 54 1 5 3 4 5 3 5 2 52 0|155 104 1-3 4-2 6 1 7 3 6 3 5 5 5 5 5 7 8 17 6 22 4 26 1 14-1 30-4 66-4 35-5 22-8 19-6 11-3 5-4 4-8 5-12 4-4-2-2-4-2-73 1-47 5-101 0-25'],
        E: [59.9, '49-18-6 1-4 3-4 4-2 5-6 106 0 48 2 75 0 51-5 98-2 50 2 77 2 7 2 4 3 2 3 2 5 1 74-1 116 4 48 0 7-2 4-2 3-4 2-4 0-5-10-82-2-5-3-4-4-3-6-1-48 0-67-2-3-1-2-3 1-39 2-38 2-3 2-1 2-1 55 3 20 0 5-1 6-4 4-7 1-4 1-21-1-65-2-6-3-5-4-3-5-2-76-2-2-1-3-2 0-3-1-24-1-48 1-24 1-3 3-2 64 2 43 0 25-1 5-1 4-3 4-5 2-7-3-61-1-21-1-4-2-3-3-3-4-2-5-1-71 0-68-3-49-1', '47-13-6 1-5 4-4 4-1 5 1 50 1 51-6 125 0 49 2 103-2 48-4 74 1 7 2 3 3 3 4 2 4 1 72-3 45-1 49 1 72 3 6-2 4-2 2-3 2-5 1-4-3-79-1-5-4-5-4-2-5-1-71-3-48-1-3-1-2-3 0-39 0-41 1-4 4-1 19 0 62 2 7-2 3-3 2-3 1-3 0-4-1-43 0-42-1-5-2-4-3-2-7-3-42-2-39 0-4-2-1-4 5-74 0-26 1-3 2-1 3-1 44 0 87 4 7-2 5-4 2-6 1-6-9-76-2-5-5-6-7-3-73-3-71 0', '244 402-22-16-8-22 3-20 18-19-1-7-84 1 1 88 89 1'],
        F: [57, '46-17-7 1-5 3-4 4-3 6-3 96 0 50 5 119 0 47-3 74 0 48 4 70 1 6 3 4 4 3 4 2 5 1 117-4 48 0 73 3 6-1 4-2 3-4 2-4 0-5-11-78-3-6-3-5-5-2-5-2-72-2-47 0-3-2-2-3 3-90 2-4 3-2 19 0 61 1 7-3 3-2 3-4 2-7 0-40-2-40-2-6-2-4-3-3-5-2-4-1-41-2-39 0-3-1-1-2-2-25-1-48 3-112-1-5-3-6-5-3-5-1', '41-18-7 0-6 4-4 5-1 7 3 49 1 46-3 123 1 46 4 96 0 49-3 94 2 7 3 5 4 3 4 2 5 1 46-1 97-3 45 0 47 2 8-2 4-2 4-4 2-4 0-6-5-79-2-6-4-5-5-3-7-2-66-1-46 1-3-2-2-3 0-44-2-44 2-3 4-2 74-1 4 0 3-2 3-3 3-4 1-7-2-40-1-42-1-7-3-4-3-3-3-2-4-1-26-1-49 1-3-1-2-2 0-2 2-70 0-45-3-66-2-6-3-5-6-4-6-2-49-2'],
        G: [68.6, '7 250 0 35 3 32 6 30 9 30 11 29 7 13 14 25 18 25 19 22 9 9 11 8 12 7 12 6 15 4 13 3 13 1 12 0 13-1 12-2 12-3 11-4 11-5 9-6 10-7 15-15 13-17 11-20 8-21 5-22 4-23 1-33 0-14-1-4-2-4-3-3-4-3-4-1-89-3-8 1-6 5-3 6-5 49-3 13-4 14-5 5-8 3-8-1-7-4-8-9-4-7-8-22-7-27-5-30-1-16-1-35 3-85 2-33 2-14 4-13 4-12 5-9 5-5 5-2 3-1 8 0 7 4 6 6 3 5 7 13 7 23 3 16-1 3-3 2-24-1-6 1-6 4-2 3-2 4 0 5 2 25 4 51 3 8 5 5 4 2 5 1 65 0 62-2 5-2 5-3 4-6 2-6 1-75-6-123 0-51-2-6-2-4-5-4-5-1-35-2-7 1-5 3-4 5-1 4-6 22-2 2-3 1-4-1-12-15-11-9-8-6-15-8-16-5-9-2-21-2-16 0-17 3-18 7-16 9-14 12-11 13-12 17-9 21-8 22-6 22-4 22-4 24-5 49', '5 252 2 31 4 31 10 47 12 46 10 28 13 24 15 22 10 11 10 9 11 8 11 6 12 5 16 5 14 2 14 1 25-1 12-2 11-3 11-3 10-5 10-6 10-7 16-15 14-16 12-19 10-22 8-22 5-24 2-12 2-24 0-13-1-5-2-4-4-4-4-2-5-2-85-3-5 1-4 1-6 4-3 7-5 35-2 16-4 14-6 15-6 6-7 2-8 0-7-4-3-4-4-6-7-18-9-41-7-44-3-33 0-29 2-35 3-31 5-26 4-15 4-13 8-16 6-6 6-3 11-2 7 2 5 4 3 4 5 9 3 7 4 15 2 23-1 4-4 2-24-1-7 2-6 4-5 7-1 7 3 52 3 26 3 7 4 5 7 3 26 0 42 0 61-3 6-1 5-4 5-5 2-7 1-51 5-100 0-47-2-49-1-6-3-6-5-4-6-2-35-3-7 1-5 4-4 5-2 5-4 20-2 3-3 1-3-2-16-17-14-12-16-8-16-5-10-2-22-2-18 0-16 3-18 7-15 10-14 13-11 15-10 15-9 20-15 40-7 22-5 23-6 27-6 41-1 14', '218 318 102 5 2-4-7-24 1-12 7-14-3-5-134 0-11-6-10-86 8-9 33-2 4-6-6-34-12-26-14-11-19 4-12 15-11 34-6 85 0 59 5 48 8 43 11 30 8 10 8 4 12 0 10-7 11-32 7-49'],
        H: [71.2, '40-22-7 1-5 3-3 4-1 6 2 53 1 25-3 96 0 51 7 124-1 48-2 77 0 26 2 6 5 6 4 2 4 1 94 11 6-1 5-3 3-4 1-5 0-48 3-92-1-45 1-3 3-1 45-1 3 2 2 3 1 24-1 49-2 77 0 26 2 7 6 5 6 2 95 4 3 0 5-1 5-5 2-7 1-52 2-76-1-48-4-74-2-52 2-97 0-49-2-51-2-8-5-5-5-3-26-2-72-3-6 1-5 4-3 5 0 5 3 75-1 47-2 71-2 3-3 1-44 1-4-2-1-4 3-111-3-71-2-7-5-6-7-3', '47-21-8 0-7 4-4 6-2 7 0 51 3 99-1 48-3 77-1 50 4 96 0 26-2 53 2 8 5 5 7 4 46 5 46 3 8-3 6-4 4-6 1-5 2-48 0-45-3-89 2-3 3-1 42-1 3 1 2 4 3 95 0 25-1 52 1 4 1 4 5 6 8 2 45 5 45 6 6-1 4-1 4-3 3-3 3-8 2-53-1-51-3-72 0-24 5-150-3-99 0-53-2-7-5-6-7-4-46-6-47-4-8 2-6 4-3 5-1 5-1 26 4 119-1 47-2 3-3 1-42 2-3-2-2-3 1-22-1-44-3-68 0-48-2-7-5-6-7-3-47-3'],
        I: [35.6, '51-21-6 0-6 2-4 4-3 6-1 5-3 48-2 51 3 123-2 50-5 101 0 48 2 78 2 6 4 5 4 3 5 2 45 6 47 4 4 0 7-2 6-5 3-6 1-6-2-123 7-151-3-122 2-52 2-53-1-4-3-4-4-3-5-2-50-4', '45-17-7 1-5 3-3 5-2 6 3 51 0 48-4 101 0 49 4 97 0 26 0 26-4 100 2 5 2 3 4 3 4 2 94 4 5-2 5-3 3-4 1-5 4-99 1-52-4-97-1-24 1-25 4-102-1-48-2-51-2-4-3-5-4-3-4-1'],
        J: [41.3, '11-15-4 1-3 3-2 4-2 5 3 66 2 5 2 4 3 3 7 3 5 0 9-2 7-1 8 0 5 2 2 2 2 3 4 19 0 30-3 97 1 46 3 97-1 49-3 69 1 5 2 5 2 2 4 3 4 1 72 9 23 2 5-1 4-1 3-4 3-4 1-4 4-100 0-51-3-75-1-49 4-118-2-30-3-13-3-12-5-12-5-12-7-11-7-9-9-9-8-7-11-6-11-5-13-4-13-3-22-1-15 1-15 2', '16-13-4 2-4 3-2 4-1 5 1 66 1 5 2 4 3 3 7 2 4 0 11-3 8-2 6 0 6 2 2 2 2 3 1 8 2 10 0 22-4 58 0 47 2 119-2 49-4 70-1 23 1 5 2 4 2 3 4 2 4 1 49 5 45 5 7 0 3-2 3-3 2-3 2-5 2-50 4-75 0-52-2-97 1-50 4-69-2-30-2-14-3-13-4-12-4-11-6-11-7-10-9-8-9-8-9-6-11-4-13-4-13-2-22 0-24 3-15 4'],
        K: [69.8, '151 155-1-2 3-67 0-44-2-43-1-5-2-4-3-3-4-2-4-2-4-1-45 2-46 1-5 1-4 2-5 5-2 7 2 50 0 25-4 124 1 48 4 76 1 25-1 48-3 72 0 27 2 8 4 5 7 3 26 3 68 4 6-1 6-4 4-6 1-7 1-50 3-71 2-4 4-1 3 1 2 2 65 129 2 4 3 3 5 3 6 1 94 3 5 0 4-2 5-4 3-5 1-6-1-7-22-47-49-109-22-47-1-2 14-47 14-43 44-111 25-68 1-4-1-5-3-7-4-4-6-3-48-13-45-12-7-1-7 3-4 3-2 4-14 45-16 46-17 47-20 48-3 2-5-1', '149 158 0-2 2-68 0-44-2-42 0-4-2-4-6-5-8-3-47 1-44-2-5 1-3 1-5 5-2 7 2 49 0 25-3 124 5 148 0 25-3 96 0 26 2 7 5 6 6 3 46 6 46 4 7-1 5-4 4-4 1-7 0-44 3-82 2-4 5-1 2 1 2 2 67 131 5 6 5 3 5 0 46 0 50 2 4 0 5-2 4-4 2-4 1-6-1-6-33-68-40-88-22-46-1-3 14-47 14-43 45-113 25-66 0-8-3-6-4-4-5-3-72-19-25-6-5 0-5 3-3 3-2 4-14 46-16 47-18 49-19 49-5 2-4-1', '153 506 18-14 15-4 16 1 19 11 5-5-68-136-5-3-4 5 0 140|228-1-19 12-19 5-18-5-16-15-7 3 0 155 16 28 6-3 60-174'],
        L: [58.2, '46-16-6 0-5 3-3 5-2 6 1 51 0 26-3 73-1 48 4 100 0 49-4 97 0 53 1 5 3 4 4 3 6 2 45 6 47 4 5-1 5-4 2-4 2-6 0-50 4-116 0-23-4-121 1-45 2-48 3-3 3-1 89-4 43 0 5-1 3-2 5-6 2-7-4-42-5-40-2-5-4-5-5-3-5-1-45 1-73 2-46 1', '45-16-7 2-6 4-4 6-2 7 0 49 3 122 0 25-4 97-1 24 4 125-1 51 2 5 3 3 4 3 5 2 95 5 5-2 5-4 3-5 1-6 1-48-4-127 1-24 4-98 1-26-2-78 2-3 3-1 131 5 5-1 4-2 3-3 2-3 2-4 0-4-5-40-4-40-2-6-4-4-4-3-5-1-142-4-45 0'],
        M: [98.5, '147 203-2 4-4 1-3-2-1-4-3-110 2-44 2-46 0-4-1-4-2-3-3-2-7-2-76-2-4 1-4 1-6 5-4 8-4 77 0 48 3 100-2 51-4 72-1 49 3 102 2 5 2 4 5 3 6 2 91-1 43 1 6-1 5-3 2-3 2-4 20-91 12-46 28-87 2-3 3-1 4 1 2 2 14 71 11 49 26 98 4 6 4 4 6 1 122 4 7-1 6-4 3-5 1-5-2-75-1-50 1-25 4-71 1-50-3-123 2-48 2-52-1-6-3-5-4-2-5-2-96-5-4 1-4 1-3 3-3 3-2 5-1 4-4 74 0 47 2 74-1 3-4 2-3-1-2-3-22-86-9-42-12-68-1-5-5-5-7-2-59-2-5 0-5 2-3 4-3 5-27 93-11 45', '144 198-2 4-3 1-4-2-2-3-3-71 0-23 3-100-2-7-4-6-4-2-4-1-25 0-50-4-7 2-4 3-2 3-3 7-3 127 1 24 5 99 0 25 0 26-3 72 0 49 4 77 1 6 4 6 6 3 5 2 65 2 69-1 6-1 5-4 2-4 2-3 13-71 11-45 19-65 12-46 2-3 3-1 3 2 2 3 20 93 11 48 20 74 4 7 5 4 7 2 75 7 49 2 6-2 4-3 4-5 1-6-3-52-1-50 3-121-1-51-5-96 1-49 2-77-1-6-3-5-4-3-4-1-48-3-50-5-4 1-4 1-6 5-2 5-1 4-2 96-1 46 2 46-1 4-4 1-3-1-2-3-14-47-11-46-13-74-5-24-2-6-6-5-7-2-55 0-4 1-5 2-4 4-3 4-26 95-12 45'],
        N: [75.8, '157 197-3 3-3 0-3-1-2-4-4-119 0-24 2-51-2-8-3-3-4-3-8-3-42-3-40-1-5 0-4 2-7 6-3 8-2 52 0 52 4 96-1 50-3 77-1 48 4 99 1 27 2 8 5 6 4 2 4 0 48 2 50 4 7-1 6-4 4-6 9-21 36-102 16-40 9-21 2-2 3-1 3 2 2 3-1 48 5 121 0 5 2 5 6 5 3 2 5 1 79 5 5 0 5-2 5-4 2-4 2-4 1-5 0-26-4-99 0-23 4-127 0-48-4-98 0-26 2-52-2-7-3-4-5-4-5-1-78-5-8 2-4 2-3 2-3 5-10 21-19 43-41 104', '152 209-2 3-4 0-3-1-2-4 1-46-3-111 2-49-2-7-5-6-7-2-58-3-21-1-7 2-6 5-3 6-2 29 0 51 3 97-2 50-4 76-1 48 3 100-1 52 2 7 4 4 7 2 47 2 47 3 7-2 4-3 4-4 19-44 35-89 18-42 10-21 1-2 3-1 4 1 2 4-1 44 3 92-1 48 2 6 5 6 6 2 74 5 5 0 5-3 6-5 2-4 0-4 1-50-2-124 1-24 5-102 0-25-2-121 1-53-1-6-4-4-3-3-5-1-74-5-6 1-6 4-3 4-10 23-48 110'],
        O: [68.1, '9 281 0 28 3 28 5 26 5 24 8 24 7 21 9 19 9 17 13 17 13 14 15 10 15 8 18 6 21 4 22 1 35-5 4-2 31-14 30-24 23-30 17-39 10-46 6-54 5-59 0-42 0-15-2-26-4-26-6-25-8-23-8-20-9-20-10-19-12-17-14-15-16-13-15-9-17-5-20-4-23-1-20 2-20 4-22 7-19 10-14 11-13 12-11 17-10 18-7 19-6 21-4 22-7 50-5 56-2 28|154 406-4-7-3-8-3-11-5-26-2-14-3-30 0-16 0-34 7-99 5-40 5-17 5-9 7-5 8-1 5 0 6 2 3 3 4 4 6 13 6 20 4 28 3 36 0 20-1 43-7 94-3 26-5 19-3 7-3 5-5 5-4 1-5 1-8-1-6-5', '10 282 1 44 1 14 4 24 5 24 7 22 8 20 9 19 12 21 11 15 13 14 15 12 17 10 20 6 19 3 23 1 37-6 32-15 5-3 24-22 22-34 15-38 11-43 9-54 4-61 0-30-2-27-4-27-11-47-13-45-8-23-10-21-10-18-13-15-15-12-16-8-17-5-21-3-25-1-20 2-20 4-21 7-18 9-14 11-12 13-13 17-11 21-8 20-7 21-5 23-4 23-3 25-2 52|151 403-3-6-3-7-3-10-4-24-1-14-1-47 2-133 1-15 3-23 2-10 3-7 4-7 5-6 7-3 8 0 5 1 5 3 4 5 3 5 6 17 6 24 4 29 4 36 1 21-1 42-3 35-4 31-6 38-6 17-3 6-4 5-5 4-4 2-5 0-7-1-6-4'],
        P: [66.1, '101 516 50-2 40-4 23-2 21-5 13-4 21-9 11-7 18-14 11-11 8-12 7-12 5-12 5-16 3-18 2-18 1-19-1-16-2-16-3-15-4-14-5-12-6-13-7-12-8-10-16-17-10-8-10-8-19-11-22-9-12-3-21-4-22-3-16-1-3-1-1-1-1-3 3-75 0-47-2-49-1-6-3-4-6-4-5-2-98-5-5 2-5 3-3 5-1 6 2 73-4 145 1 24 4 93 0 24-1 50-3 72 0 25 2 5 3 4 4 4 5 1|154 296 1-3 3-2 9 0 7 1 11 3 12 7 6 6 5 9 3 13 1 9 1 18-2 15-4 11-4 7-6 5-9 4-12 3-15 2-4-1-2-4 1-42', '41 517 94 3 31 0 28-2 25-3 11-3 21-8 12-6 18-14 19-17 11-13 8-13 6-13 5-13 4-16 3-17 0-16 0-17-1-16-3-17-6-28-5-14-5-13-7-12-8-11-7-10-15-14-9-7-9-5-11-5-10-4-10-3-21-4-24-3-28-3-3-1-2-1 0-3 0-47 0-24-5-99-1-6-3-6-5-4-6-2-69-9-25-3-7 2-4 4-3 5-2 6 6 123-1 47-3 96 1 49 4 94 0 48-2 53 2 5 3 5 4 3|151 303 2-4 4-2 14 2 12 4 10 4 6 5 4 4 4 8 4 13 1 8 1 17-1 14-2 6-3 8-5 5-7 4-11 3-15 2-9 1-2-2-2-2'],
        R: [70.1, '163 192-3 2-4 1-3-2-1-3 3-47 0-48-2-91-1-4-2-4-2-4-4-2-8-3-45-5-43-3-5 0-5 2-6 6-2 8 2 74 0 52-1 26-4 73-2 49 3 127-2 49-3 50 1 5 2 4 3 3 4 3 5 1 42 1 68 4 21 0 21-1 18-2 16-3 17-6 15-7 14-8 13-9 14-11 11-12 12-15 8-14 5-13 6-19 2-17 0-18-2-24-2-13-2-11-7-19-9-20-6-8-11-14-13-13-10-8-1-4 41-94 42-111 1-4 0-5-2-4-2-3-4-3-5-2-46-11-45-12-8 0-3 2-4 2-4 7-47 135-9 23|149 313 1-3 4-2 17 1 12 2 15 5 7 5 4 5 4 8 3 13 2 16-1 12-2 10-3 8-3 5-5 4-7 3-9 1-11 1-20-1-3-1-2-2-1-3', '162 200-2 2-3 1-4-2-1-4-2-93 2-49 3-51 0-4-2-4-4-5-7-3-91-11-6 1-4 1-6 5-3 8-4 78-1 50 2 73 0 51-5 100-2 49 3 103 1 5 2 4 3 2 4 3 5 1 46 3 66 5 20 0 18-2 18-3 18-4 17-6 16-7 14-9 14-10 11-10 12-15 8-13 6-14 5-16 4-17 2-17 2-29-1-12-1-20-3-12-5-18-9-18-11-16-12-13-12-9-1-4 41-116 37-90 1-4-1-5-1-4-3-4-5-3-21-6-67-17-4 0-5 0-4 3-3 2-4 5-18 44-27 66-15 42|149 315 2-3 3-2 17 1 11 1 10 3 8 4 5 4 3 4 3 8 2 11 1 16-2 12-2 10-3 7-5 6-5 5-6 3-8 2-12 0-21 0-2-1-2-2 0-3 0-21'],
        S: [66.1, '-1 108-1 6 0 5 3 6 4 3 76 41 5 2 5 0 7-2 6-4 33-48 11-15 10-8 10-4 11 0 4 1 3 3 7 9 3 6 2 7 0 7 0 10-2 7-3 9-6 8-4 6-9 7-20 13-70 40-10 6-9 7-14 14-14 17-10 17-4 11-4 11-5 20-2 13-1 20 0 13 2 20 4 21 6 20 6 11 10 18 13 15 9 9 16 14 19 11 20 9 21 6 12 2 21 2 23-2 13-3 21-7 12-7 20-13 11-9 16-18 9-12 13-23 11-24 1-8-1-4-1-3-6-5-20-9-59-25-5-1-4 0-7 2-6 6-14 30-4 6-5 7-5 3-6 3-7 1-6 0-5-1-4-2-4-4-3-4-2-6-2-7 1-13 2-7 3-7 5-6 6-5 39-28 37-25 19-15 19-17 17-19 12-17 10-19 9-21 6-20 3-22 0-24-3-25-6-23-5-12-10-19-14-18-17-16-19-13-10-5-19-8-22-6-19-4-11-1-27 0-27 4-14 3-13 5-14 6-11 6-11 8-11 10-9 10-8 11-9 13-13 26', '-2 112-1 6 1 5 3 5 4 3 55 29 21 9 7 1 7-2 5-4 19-31 9-13 13-17 11-10 10-6 8-2 7 0 3 1 4 2 4 4 4 6 3 7 2 6 1 7-1 10-1 7-3 9-4 6-5 7-10 8-61 41-29 20-8 7-16 15-13 16-6 10-10 17-5 11-6 18-3 12-3 19-1 12 1 21 1 12 4 21 7 20 5 11 11 19 13 15 9 8 15 12 19 10 12 4 21 5 21 3 23 1 23-2 22-5 13-4 19-10 17-13 9-9 9-10 13-20 12-24 5-15 0-8-3-6-5-4-76-40-5-1-8 1-6 4-2 4-13 27-6 9-7 7-5 3-5 2-8 1-7-1-5-1-6-4-4-6-3-6-1-7 0-11 2-7 3-8 6-7 7-7 96-62 19-15 16-18 12-16 10-20 8-20 5-22 3-21-1-24-4-23-6-23-9-21-12-20-14-18-18-17-8-6-18-12-20-9-20-5-21-3-13 0-13 1-17 2-13 3-14 5-15 6-11 7-11 8-12 10-18 20-17 24-14 26', '73 168 12 27-1 16-6 13 6 6 93-60 12-11 9-15 4-14-1-18-6-14-17-14-12 0-12 5-22 23-30 51-10 5-16-5|247 359-13-27 1-16 8-15-6-6-88 57-11 23 4 28 6 8 8 5 13 1 13-3 13-13 20-40 10-3 18 6'],
        T: [59.1, '88 399-2 4-4 2-76 0-6 2-6 5-2 5-2 6 3 62 2 22 3 6 4 4 5 3 5 1 27 0 51 0 97-4 50 0 53 2 5 0 4-2 3-3 3-4 2-4 0-4-5-81-1-6-3-6-5-4-7-2-67-2-3-2-2-3 0-51-4-121 0-51 3-96-1-49-1-26-1-6-2-4-4-4-4-3-4-2-25-2-69-3-6 1-5 3-3 5-2 5-1 6 2 49 1 46-4 118 1 48 4 92', '88 402-2 4-3 2-77-3-7 2-5 5-3 5-1 6 8 57 4 22 3 6 4 4 5 3 6 1 77 3 47-1 100-3 52-1 4 0 4-2 3-3 2-4 1-4 0-5-6-38-4-38-2-5-3-5-5-5-6-1-67 1-4-2-1-3 2-77 0-48-5-98-2-51 3-122-1-5-3-4-4-4-5-3-95-6-6 1-4 3-3 4-2 5-3 97 0 48 6 142 0 47'],
        U: [70.4, '22 163-1 48 0 23 5 94 1 49-2 116 1 6 3 5 5 4 7 3 90 7 5 0 5-2 4-4 2-5 2-6 2-120-1-51-5-97 0-48 2-49 2-14 2-11 2-7 5-7 4-5 5-2 10-2 8 0 7 1 4 1 3 2 3 4 5 8 2 6 2 15 0 22-1 61 0 23 5 95 2 49-3 117 1 5 2 4 3 4 5 3 4 1 83 5 6-1 6-3 4-5 2-7 2-123-1-52-6-99 1-67-1-19-1-18-3-18-4-17-5-17-6-15-7-16-8-13-11-13-14-12-16-9-17-6-18-4-20-2-24-1-17 1-17 2-18 5-15 5-12 6-13 10-11 11-9 11-7 12-8 15-6 15-5 16-5 19-3 19-2 19', '20 164 2 48 2 49-1 48-4 68 0 48 3 73 1 6 3 5 5 4 8 2 48 0 46 2 5-1 5-2 3-4 2-4 1-6-2-51-1-50 0-24 4-71 0-50-3-105 0-21 3-19 2-6 5-7 3-4 5-3 6-1 8 0 7 1 5 1 5 3 3 4 4 8 2 6 3 19 3 76 2 49-1 48-4 93 1 49 2 49 1 5 2 5 4 4 4 3 6 1 43 5 41 4 6-1 6-3 5-7 1-6-2-53-1-51 4-97 1-51-2-51-2-43-2-18-5-32-7-33-11-33-7-15-10-14-13-13-16-10-17-7-17-5-22-5-22-2-17 1-16 1-18 5-13 5-14 8-14 10-14 14-11 13-9 13-10 18-7 16-6 15-5 19-3 18-2 19'],
        V: [66.1, '113-18-5 1-4 2-4 4-1 5-13 73-4 23-11 45-26 97-10 47-13 69-10 48-25 98-1 5 1 4 2 3 3 3 4 2 4 1 69 1 44 2 6-1 5-5 3-6 20-92 7-46 13-88 1-3 4-2 3 1 2 3 22 89 9 46 14 91 2 6 5 5 8 2 86 1 6-2 5-2 3-5 2-5 1-4-17-98-11-48-24-91-5-24-18-97-4-23-12-46-20-74-3-4-2-3-5-3-4-1', '119-19-5 1-5 2-3 4-3 5-26 97-10 46-12 73-10 49-6 23-19 69-12 48-19 98 0 4 1 4 2 4 4 3 4 2 5 1 63-1 43 1 8-2 5-4 3-7 14-92 9-47 22-89 3-3 3-1 3 1 2 4 13 88 8 47 19 92 2 6 5 5 4 2 4 0 64 3 22 0 7-1 5-3 3-4 2-5 0-5-13-48-12-49-10-48-12-68-10-48-28-120-9-46-13-77-1-4-3-3-4-2-4-1-52-2'],
        W: [96, '105-21-6 1-4 2-5 5-2 4-9 51-6 25-22 93-9 47-14 98-10 46-16 70-9 49-4 27 1 6 3 5 2 3 4 3 7 1 50 0 53 2 7-1 5-4 3-3 1-5 7-50 4-24 19-92 2-3 3-2 3 2 2 3 16 116 9 47 3 8 6 5 8 3 25 2 51 2 5-1 4-1 6-5 3-6 10-71 22-108 2-4 3-1 3 1 2 3 19 121 10 50 4 7 5 5 7 2 44 2 45 4 5-1 5-2 3-3 2-4 1-4 0-4-11-52-16-96-9-47-34-145-25-143-5-25-3-6-3-4-4-2-8-2-89 4-7 2-5 4-3 4-1 4-8 50-4 24-20 92-2 4-3 1-4-2-2-3-15-117-8-48-3-8-6-5-7-3', '103-14-6 1-4 2-3 4-3 4-16 74-9 45-13 97-4 24-9 46-17 69-9 48-15 95 1 6 3 5 5 4 7 3 51 3 49 1 6-2 6-4 2-4 1-4 12-98 8-52 5-26 2-2 3-1 4 1 1 2 9 50 5 25 22 95 3 6 5 4 7 3 27 1 48 4 4 0 5-2 4-4 2-5 11-90 6-47 9-46 2-3 3-1 4 1 2 3 8 46 10 46 22 88 3 6 6 5 8 2 82 1 5-1 4-2 4-4 2-4 1-4 0-5-23-94-10-49-11-69-8-46-33-144-9-45-8-48-3-7-6-5-7-1-47-1-45-2-6 2-5 4-3 3-1 4-14 73-7 47-6 51-1 3-4 1-3-2-2-3-11-50-8-48-10-73-3-7-6-5-6-1'],
        Y: [62.1, '96 197-27 70-32 89-17 46-10 24-31 67-1 7 3 6 5 5 7 2 100 3 6 0 4-3 3-3 2-4 22-60 15-42 13-44 2-3 4-1 3 2 2 2 14 43 30 101 3 5 5 3 6 1 39-1 38 1 5-1 4-2 3-3 2-4 1-4 0-4-27-90-16-46-42-107-15-44 5-93 0-44-3-68-2-6-5-5-7-2-48-2-47-4-4 0-3 2-5 5-2 4 0 4 2 73 0 49', '93 195-15 46-22 70-8 23-18 45-29 66-18 47-1 8 3 7 5 5 8 2 100 3 4 0 4-3 3-3 2-3 13-44 6-21 30-80 2-3 4-1 3 1 2 2 39 122 8 23 3 5 5 3 6 1 77-2 4-1 3-2 4-3 2-4 1-5-1-5-17-47-28-85-15-44-17-45-27-67 0-44 4-90 0-46-1-25-3-5-4-4-7-2-49-3-48-5-4 1-3 1-5 5-2 6 1 51 0 25-3 76'],
        ',': [29.5, '26-32 1 9-1 3-2 3-6 3-4 3-3 5-2 6-1 47 0 22 1 25 1 4 2 4 3 3 4 2 8 2 46-1 44 1 4-1 4-2 5-5 2-8-2-47 2-54-1-16-2-16-4-14-6-13-7-12-8-10-8-7-10-7-10-5-12-4-12-2-9 0-7 2-6 5-2 4-1 5', '31-33 1 5 2 5 0 4-3 2-5 2-4 3-4 4-1 6 1 48-1 46 1 5 1 3 6 5 7 2 44 0 43 2 5-1 4-2 5-5 2-8 1-45-2-55-3-23-5-15-6-15-9-16-13-15-9-7-9-6-15-6-11-2-8-1-7 2-6 5-2 4-1 4']
    };
})();
