/* BLUEPRINT: rules the lines of the sheet, letters the date, and draws the day strip as a dimension line with the
   moving van standing on it. css/art/blueprint.css does the rest. How a style's script works is in js/art.js.
   On a phone or tablet the same drawing is as wide as the page, and what does not fit beside it stands below it.
   Sizes here are in pixels at a 16 pixel rem, and grow with the rem. */
(() => {
    /* The two pictures of letters. For each: where it is (left, top), how wide with the room around it, and how wide the letter
       itself is. All in hundredths of a letter's height, the picture's own size included. */
    const LETTERS = {
        big: {
            width: 651.72, height: 560, row: 140, edge: 11, gap: 11, at: {
                A: [0, 0, 82.5, 52], B: [82.5, 0, 76.5, 46], C: [159, 0, 76.5, 46], D: [235.5, 0, 76.5, 46], E: [312, 0, 70.5, 40], F: [382.5, 0, 69.5, 39], G: [452, 0, 76.5, 46], H: [528.5, 0, 76.5, 46], I: [605, 0, 46.5, 16],
                J: [0, 140, 72.5, 42], L: [72.5, 140, 68.5, 38], M: [141, 140, 92.5, 62], N: [233.5, 140, 78.5, 48], O: [312, 140, 76.5, 46], P: [388.5, 140, 76.5, 46], R: [465, 140, 77.5, 47], S: [542.5, 140, 76.5, 46],
                T: [0, 280, 74.5, 44], U: [74.5, 280, 76.5, 46], V: [151, 280, 80.5, 50], Y: [334, 280, 80.5, 50], 0: [414.5, 280, 76.5, 46], 1: [491, 280, 60.5, 30], 2: [551.5, 280, 76.5, 46],
                3: [0, 420, 76.5, 46], 4: [76.5, 420, 79.5, 49], 5: [156, 420, 76.5, 46], 6: [232.5, 420, 76.5, 46], 7: [309, 420, 75.5, 45], 8: [384.5, 420, 76.5, 46], 9: [461, 420, 76.5, 46], ',': [537.5, 420, 47.5, 17]
            }
        },
        small: {
            width: 637.14, height: 396.43, row: 132, edge: 7, gap: 12, at: {
                M: [0, 0, 76, 62], O: [76, 0, 60, 46], N: [136, 0, 62, 48], D: [198, 0, 60, 46], A: [258, 0, 66, 52], Y: [324, 0, 64, 50], T: [388, 0, 58, 44], U: [446, 0, 60, 46], E: [506, 0, 54, 40], S: [560, 0, 60, 46],
                W: [0, 132, 86, 72], H: [86, 132, 60, 46], R: [146, 132, 61, 47], F: [207, 132, 53, 39], I: [260, 132, 30, 16], 0: [290, 132, 60, 46], 1: [350, 132, 44, 30], 2: [394, 132, 60, 46], 3: [454, 132, 60, 46], 4: [514, 132, 63, 49], 5: [577, 132, 60, 46],
                6: [0, 264, 60, 46], 7: [60, 264, 59, 45], 8: [119, 264, 60, 46], 9: [179, 264, 60, 46], ',': [239, 264, 31, 17]
            }
        }
    };
    // Where the pen's point is in its picture: every color has another pen
    const POINT = { blueprint: [13.3, 53.7], whiteprint: [13.3, 53.5], vellum: [12.8, 48.7], sepia: [12.8, 48.7] };
    /* The van and the house, at the size they were drawn: 52 pixels to the meter. `tail` is where the van's tailgate is in
       its picture, `door` where the end of the walk board is in the house's. Both stand 18.2 above the bottom edge. */
    const VAN = { wide: 899.6, tall: 249.6, tail: 18.2, long: 859, trailer: 606, top: 212, cab: 199 };
    const HOUSE = { wide: 546, tall: 293.8, door: 530.4, ridge: 295 };
    const UNDER = 18.2;
    const PEN = { wide: 343, tall: 98 };

    let art, crt, hero, rules, plan, letters, pen, shown, ruled, drawn, dated, rem, here, timer;
    let narrow = false;         // a phone or tablet, where the page is one column

    const el = id => document.getElementById(id);
    const limit = (value, least, most) => Math.max(least, Math.min(most, value));


    /* ---------- Ruled lines ---------- */

    /* A hand never rules two lines alike: corners cross by different amounts and the pen pools where it stops. The same
       numbers come up every time, so a line that is drawn again does not move */
    let turn = 7;
    const chance = () => (turn = turn * 16807 % 2147483647) / 2147483647;
    const past = most => { const luck = chance(); return most * (luck < .34 ? chance() * .2 : luck < .84 ? .4 + chance() * .8 : 1.8 + chance() * 1.2); };
    const n = value => +value.toFixed(2);
    const line = (d, wide, more = '') => `<path d="${d}" stroke-width="${n(wide)}"${more && ` style="${more}"`}/>`;
    function rule(x0, y0, x1, y1, wide, over = 0) {
        const long = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / long, uy = (y1 - y0) / long, a = past(over), b = past(over), pool = (1.5 + chance() * 2) * rem;
        x0 -= ux * a; y0 -= uy * a; x1 += ux * b; y1 += uy * b;
        return line(`M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`, wide) + (long > 20 * rem && wide >= .8 * rem && wide < 2 * rem
            ? line(`M${n(x0)} ${n(y0)}l${n(ux * pool)} ${n(uy * pool)}M${n(x1)} ${n(y1)}l${n(-ux * pool)} ${n(-uy * pool)}`, wide * 1.35) : '');
    }
    const box = (x0, y0, x1, y1, wide, over) => rule(x0, y0, x1, y0, wide, over) + rule(x1, y0, x1, y1, wide, over) + rule(x1, y1, x0, y1, wide, over) + rule(x0, y1, x0, y0, wide, over);
    const arrow = (x, y, way, long = 11, half = 2.3) => `<path class="solid" d="M${n(x)} ${n(y)}l${n(-way * long * rem)} ${n(-half * rem)}v${n(2 * half * rem)}z"/>`;
    // Slanted strokes from x0 to x1, standing on y
    function hatch(x0, x1, y, tall, step) {
        let d = '';
        for (let x = x0; x < x1 - 1; x += step) { const run = Math.min(tall, x1 - x); d += `M${n(x)} ${n(y)}l${n(run)} ${n(-run)}`; }
        return d;
    }

    // The ink skips where the paper has hollows: every line is drawn with a picture of worn ink
    const ink = () => `<defs><pattern id="drawing-ink" patternUnits="userSpaceOnUse" width="${128 * rem}" height="${128 * rem}" patternTransform="rotate(27)"><rect width="100%" height="100%" fill="var(--line-ink)" opacity=".2"/><image href="images/art/blueprint/${art.color()}/ink.webp?v=${VERSION}" width="${128 * rem}" height="${128 * rem}"/></pattern></defs>`;
    const svg = (inside, name = '') => `<svg class="${name}"><g stroke="url(#drawing-ink)">${inside}</g></svg>`;


    /* ---------- The border and the title block ---------- */

    function drawRules() {
        const device = rules.parentElement, sheet = device.getBoundingClientRect(), W = sheet.width, H = sheet.height, r = rem;
        const at = item => { const b = (typeof item === 'string' ? device.querySelector(item) : item).getBoundingClientRect(); return { l: b.left - sheet.left, t: b.top - sheet.top, r: b.right - sheet.left, b: b.bottom - sheet.top }; };
        const edge = narrow ? at('.fields').l - 9 * r : 21.5 * r, top = narrow ? 14 * r : 19.5 * r, column = narrow ? W - edge : at('.fields').r + 1 * r;
        turn = 7;
        // The border: a heavy line, a fine one outside it, and marks at the middle of each side
        let d = box(edge, top, W - edge, H - top, 2.4 * r, (narrow ? 1.5 : 3) * r) + box(edge - 4 * r, top - 4 * r, W - edge + 4 * r, H - top + 4 * r, .6 * r, 4 * r);
        if (!narrow) {
            for (const y of [[9 * r, top + 8.5 * r], [H - top - 8.5 * r, H - 9 * r]]) d += rule(W / 2, y[0], W / 2, y[1], 1.4 * r);
            d += rule(10.5 * r, H / 2, edge, H / 2, 1.4 * r) + rule(W - edge, H / 2, W - 10 * r, H / 2, 1.4 * r);
            d += rule(column, top, column, H - top, .6 * r) + rule(column + 4 * r, top, column + 4 * r, H - top, 1.4 * r);
        }
        // One line under each part of the title block
        const under = (y, wide) => { d += rule(edge, y, column, y, wide * r); };
        const [pack, load, weight, distance] = [...device.querySelectorAll('.field')].map(at);
        const pairs = distance.l > weight.l + 1, half = pairs && narrow ? (weight.r + distance.l) / 2 : distance.l;     // weight and distance share a line, on a phone the dates do too
        under(at(narrow ? '.top' : '.nameplate').b, 1.4); under(load.b, 1); under(Math.max(weight.b, distance.b), 1);
        if (!(pairs && narrow)) under(pack.b, 1);
        if (!pairs) under(weight.b, 1);
        else d += rule(half, narrow ? pack.t : load.b, half, Math.max(weight.b, distance.b), 1 * r);
        under(at('.alaska').b, 1.4); under(at('.actions').b, 1);
        // The facts under the van are rows of the same schedule
        if (narrow && answer) for (const fact of [...device.querySelectorAll('.stats > div + div')].map(at)) { under(fact.t, 1); under(fact.b, 1); }
        const lamps = narrow ? [] : [...device.querySelectorAll('.lamp')].map(at), rows = [...new Set(lamps.map(lamp => n(lamp.b)))];
        if (!narrow) {
            rows.forEach((y, i) => under(y, i === rows.length - 1 ? 1 : .6));
            if (rows.length === lamps.length) d += rule(lamps[0].l + 36 * r, lamps[0].t, lamps[0].l + 36 * r, lamps.at(-1).b, .6 * r);
        }
        // Places for the two Alaska areas: dashed while they are only a possibility, solid for the one that counts
        const alaska = document.body.dataset.alaska === 'on';
        device.querySelectorAll('.region').forEach(region => {
            if (!region.offsetWidth) return;        // on a phone they are there only when Alaska is on
            const b = at(region), chosen = alaska && region.querySelector('input').checked;
            d += chosen ? box(b.l, b.t, b.r, b.b, 2 * r, 2 * r) : `<g stroke-dasharray="${n(5 * r)} ${n(3 * r)}"${alaska ? '' : ' opacity=".8"'}>${box(b.l, b.t, b.r, b.b, 1 * r, 1.5 * r)}</g>`;
        });
        const settings = at('.settings-button');
        d += box(settings.l - 3 * r, settings.t - 3 * r, settings.r + 3 * r, settings.b + 3 * r, 1 * r, (narrow ? .8 : 2) * r);
        const all = ink() + d;
        if (all === ruled) return;
        ruled = all;
        rules.innerHTML = `<svg>${ink()}<g stroke="url(#drawing-ink)">${d}</g></svg>`;
    }


    /* ---------- The date ---------- */

    function word(text, set) {
        const { at, gap, edge, row } = LETTERS[set], list = [];
        let wide = 0;
        for (const letter of text.toUpperCase()) {
            if (letter === ' ') { wide += 16; continue; }
            if (letter === ',') wide -= 5;          // tucked under the letter before it
            const [x, y, room, own] = at[letter];
            list.push({ x, y, room, row, left: wide - edge, set, el: Object.assign(document.createElement('i'), { className: set === 'big' ? 'big' : '' }) });
            wide += own + gap;
        }
        return { list, wide: (wide - gap) / 100 };
    }
    let rows = null;
    function letter(answer) {
        const text = answer ? Calc.toLong(answer.rdd) : '';
        if (text === shown) return;
        shown = text;
        rows = dated = null;
        letters.replaceChildren();
        if (!text) return;
        const [weekday, month, day, year] = text.split(' ');
        rows = [word(weekday, 'small'), word(`${month} ${day}`, 'big'), word(year, 'small')];
        rows.flatMap(row => row.list).forEach((item, i) => { item.el.style.setProperty('--i', i); letters.append(item.el); });
    }
    function setRow(row, size, left, top) {
        row.list.forEach(item => {
            const { width, height, edge } = LETTERS[item.set], px = value => `${n(value * size / 100)}px`;
            Object.assign(item.el.style, { left: `${n(left + item.left * size / 100)}px`, top: `${n(top - edge * size / 100)}px`, width: px(item.room), height: px(item.row), backgroundSize: `${px(width)} ${px(height)}`, backgroundPosition: `${px(-item.x)} ${px(-item.y)}` });
        });
    }

    /* Sizes the date to the room it has, `tall` pixels under the heading. The month and day fill the width, the weekday goes
       above them and the year tucks in under the day. The pen lies beside the year, on the line it is ruling */
    const least = () => 26 * rem + (rows ? (11 + 40 + 10 + limit(hero.clientWidth / rem / rows[1].wide, 40, 118) * 1.085 + 40) * rem : 150 * rem);
    function setDate(tall) {
        const r = rem, wide = hero.clientWidth, from = hero.querySelector('h2').offsetHeight, now = [shown, tall, wide, from, r, here, narrow, art.color()].join();
        if (now === dated) return;
        dated = now;
        letters.querySelectorAll('.guide, svg').forEach(old => old.remove());
        const guide = y => { const g = letters.appendChild(document.createElement('i')); g.className = 'guide'; Object.assign(g.style, { left: `${-6 * r}px`, top: `${n(y)}px`, width: `${n(wide + 6 * r)}px`, height: 0 }); };
        let base, start = 0, room = wide;
        if (rows) {
            let big = Math.min(wide / rows[1].wide, 196 * r), small = Math.min(58 * r, big * (narrow ? .5 : .66), wide / rows[0].wide), gaps = [11 * r, Math.max(14 * r, big * .12), 0];
            const total = () => gaps[0] + small + gaps[1] + big * 1.085 + gaps[2] + small + 3 * r;
            if (narrow) tall = from + total() + 12 * r;       // it can be as tall as it likes
            const space = tall - from;
            if (total() > space) { const k = space / total(); big *= k; small *= k; gaps = gaps.map(gap => gap * k); }
            const spare = Math.max(0, space - total());
            gaps = [gaps[0] + Math.min(spare * .2, 16 * r), gaps[1] + Math.min(spare * .22, 18 * r), Math.min(spare * .22, 18 * r)];
            const first = from + gaps[0], second = first + small + gaps[1], third = second + big * 1.085 + gaps[2];
            base = third + small;
            const yearWide = rows[2].wide * small, yearLeft = rows[1].wide * big - big * .3 - yearWide, right = yearLeft > (narrow ? 150 : 340) * r;     // a short month leaves no room before the year
            setRow(rows[0], small, 0, first);
            setRow(rows[1], big, 0, second);
            setRow(rows[2], small, right ? yearLeft : 0, third);
            [first, first + small, second, second + big, third, base].forEach(guide);
            start = right ? 0 : yearWide + 20 * r;
            room = right ? yearLeft - 8 * r : wide;
            const real = (selector, size, left, top) => {
                const item = hero.querySelector(selector);
                if (item && here) [['font-size', size], ['left', left], ['top', top]].forEach(([name, value]) => art.set(item, name, `${n(value)}px`));
            };
            real('.rdd-weekday', small, 0, first);
            real('.rdd-date', big * .95, 0, second);
            real('.rdd-year', small, right ? yearLeft : 0, third - second);
        } else if (narrow) {
            pen.style.display = 'none';
            return art.set(hero, '--tall', null);
        } else {
            base = Math.min(tall - 8 * r, 262 * r);
            guide(base);
        }
        art.set(hero, '--tall', `${n(base)}px`);
        // The line it has ruled so far, and the pen with its point at the end
        const [px, py] = POINT[art.color()], size = Math.min(1, (room - start - 66 * r) / (PEN.wide * r)) * r, fits = size > (narrow ? .4 : .72) * r, stroke = limit(room - start - PEN.wide * size - 10 * r, (narrow ? 24 : 60) * r, 150 * r);
        pen.style.display = fits && base + 8 * r < tall + 26 * r ? '' : 'none';
        if (!fits) return;
        Object.assign(pen.style, { left: `${n(start + stroke - px * size)}px`, top: `${n(base - py * size)}px`, width: `${n(PEN.wide * size)}px`, height: `${n(PEN.tall * size)}px` });
        pen.style.setProperty('--stroke', `${n(stroke)}px`);
        letters.insertAdjacentHTML('beforeend', svg(rule(start - (start ? 0 : 6 * r), base + .3 * r, start + stroke, base, 1.5 * r)));
        Object.assign(letters.lastChild.style, { left: 0, top: 0, width: `${n(wide)}px`, height: `${n(base + 4)}px` });
    }


    /* ---------- The van, the house and the dimensions ---------- */

    // How high the house stands above the ground where the edge of the drawing cuts it, `d` to the left of the van
    const roof = d => d >= HOUSE.ridge ? 277 : 277 - .65 * (HOUSE.ridge - d);

    function drawPlan(answer) {
        const r = rem, sheet = crt.getBoundingClientRect(), W = narrow ? plan.clientWidth : sheet.width;
        let H = sheet.height, from = { left: 0, top: 0 };       // on a phone the drawing has its place in the column, and `from` is where
        const set = (name, value) => art.set(crt, name, `${n(value)}px`), put = (name, side, value) => set(name, from[side] + value);
        const edge = narrow ? 0 : 14 * r, close = narrow ? 0 : limit((H / r - 600) / 170, 0, 1);          // a short window has everything closer together
        const step = { numbers: 27 + 6 * close, line: 48 + 10 * close, spread: 65 + 15 * close, words: 70 + 17 * close, gap: 14 + 5 * close };

        // Across: one step for each day. The line starts further in when pickup would leave no room for the house and the spread
        const cells = [...el('route-days').children], last = cells.length - 1, of = name => cells.findIndex(cell => cell.classList.contains(name));
        const load = answer ? of('load') : 0, x1 = W - (narrow ? 26 : 34) * r;
        let x0 = (narrow ? 14 : 22) * r, day = 0, xLoad = narrow ? limit(W * .23, 72 * r, 200 * r) : limit(W * .3, 200 * r, 240 * r), xDue = x1;
        const [transit, season, spread] = [...document.querySelectorAll('.stats > div')], notes = el('notes'), rdd = el('route-rdd'), farPack = document.querySelector('#route-top span:not(.month)');
        // Measured before anything is moved, so the browser lays the page out once and not at every line
        let half = transit.offsetWidth / 2 + 9 * r;
        // The days in Alaska stand under the transit time where the page is too narrow for one line
        const note = el('transit-note'), noteTall = note.textContent && getComputedStyle(note).position === 'absolute' ? 16 * r : 0;
        const portName = (document.querySelector('.route-key .port')?.parentElement.offsetWidth || 0) / 2, loadWide = el('route-load').offsetWidth, rddWide = rdd.offsetWidth;
        if (answer) {
            const wish = narrow ? xLoad : limit(W * .3, spread.offsetWidth + 34 * r, 240 * r), part = load / last;
            if (x0 + (x1 - x0) * part < wish) x0 = (wish - part * x1) / (1 - part);
            day = (x1 - x0) / last;
            xLoad = x0 + load * day;
            step.raw = last - Math.round((answer.rdd - answer.rawRdd) / 864e5);
            step.first = Math.round((answer.earliest - answer.load) / 864e5) + load;
            xDue = x0 + step.raw * day;
        }
        const x = i => x0 + i * day, tooOld = Boolean(farPack) && of('pack') < 0;

        // Down: the ground, numbers, line, spread, words, transit
        let ground, wordsAt, wordsTall = 0, transitAt, van, roofAt, copyEnd = 0, transitDrop = 0;
        const roofOf = k => Math.max(roof((xLoad - edge) / k / r), VAN.top) * k * r;
        if (answer && half * 2 + 34 * r > xDue - xLoad) transitDrop = 19 * r;       // the words don't fit in the line and go under it
        if (narrow) placeNarrow(); else placeWide();
        const numbers = ground + step.numbers * r, base = ground + step.line * r, spreadAt = ground + step.spread * r;

        /* A phone or tablet: from the roof down, as large as the page is wide. The season, the spread and the notes stand
           below the drawing, in css. */
        function placeNarrow() {
            van = Math.min((x1 - xLoad) / VAN.long, r);
            if (van < .27 * r) van = Math.min(.27 * r, (W - 6 * r - xLoad) / VAN.long);      // a short strip: the van may pass the RDD
            roofAt = 5 * r;
            ground = roofAt + roofOf(van / r);
            step.words = 71;
            wordsAt = ground + step.words * r;
            if (!answer) step.line = 34;
            H = ground + (step.line + 14) * r;
            if (answer) {
                step.tight = xDue - rddWide - 20 * r < xLoad;
                step.rdd = xDue - xLoad < loadWide + rddWide + 40 * r ? 20 * r : 0;
                wordsTall = 20 * r + step.rdd;
                transitAt = wordsAt + wordsTall + 17 * r;
                H = transitAt + transitDrop + 21 * r + noteTall;
                step.pack = H - 2 * r;
                if (tooOld) H += farPack.offsetHeight + 6 * r;
            }
            setDate(0);
            plan.style.height = `${n(H)}px`;
            from = { left: plan.offsetLeft, top: plan.offsetTop };
            if (answer) set('--due', from.left + (step.tight ? x1 : xDue));
        }

        // A desktop: from the bottom of the sheet up. The words say how much room they need, and the van takes what is left
        function placeWide() {
            const words = item => item.getBoundingClientRect();
            const copy = words(el('copy-dates')), messageLeft = words(document.querySelector('.message')).left - sheet.left, below = words(document.querySelector('.types')).top - sheet.top > 60 * r;
            copyEnd = copy.bottom - sheet.top + 6 * r;
            if (answer) {
                const beside = xDue - xLoad - 40 * r - Math.max(season.offsetWidth, loadWide + 11 * r), spreadLeft = Math.max(edge, Math.min(x(step.first), xLoad - 14 * r - spread.offsetWidth)), aside = spreadLeft - edge - 20 * r;
                const lay = (wide, left) => { set('--notes-wide', wide); set('--notes-left', left); };
                // Beside the RDD if there is room, on the left under the house if there is more there, or on a row of their own
                const lone = beside < Math.max(rddWide, notes.hidden ? 0 : 170 * r);
                notes.classList.remove('aside');
                lay(lone ? xDue - edge - 11 * r : beside, lone ? edge : xDue - 11 * r - beside);
                let notesTall = notes.offsetHeight;
                const rddDown = lone ? season.offsetHeight + 4 * r : 0;
                if (notesTall > 40 * r && aside > 240 * r) {
                    notes.classList.add('aside');
                    lay(aside, edge);
                    if (notes.offsetHeight >= notesTall) { notes.classList.remove('aside'); lay(beside, xDue - 11 * r - beside); }
                    notesTall = notes.offsetHeight;
                }
                const besideRdd = !notes.classList.contains('aside');
                wordsTall = Math.max(38 * r, rddDown + (besideRdd ? 20 * r + notesTall : 20 * r), besideRdd ? 0 : notesTall);
                if (tooOld) wordsTall = Math.max(wordsTall, 46 * r);
                set('--spread', spreadLeft); set('--due', xDue); set('--pack-wide', xLoad - edge - 14 * r);
                step.rdd = rddDown; step.notes = besideRdd ? rddDown + 20 * r : 0;
            } else { set('--notes-wide', W * .6); set('--notes-left', edge); }
            transitAt = H - 27 * r - noteTall - transitDrop; step.pack = transitAt - 16 * r;
            wordsAt = transitAt - step.gap * r - wordsTall; ground = wordsAt - step.words * r;

            /* How large the van can be: from the pickup line to the RDD, clear of the message and the Copy scale, and low
               enough to leave the date a good size */
            const heroFrom = hero.offsetTop, need = heroFrom + least() + 14 * r;
            const clears = k => {
                const end = xLoad + VAN.long * k * r, trailer = xLoad + VAN.trailer * k * r;
                if (end > messageLeft - 4 * r && ground - VAN.cab * k * r < copyEnd) return false;
                if (trailer > messageLeft - 4 * r && ground - VAN.top * k * r < copyEnd) return false;
                return ground - roofOf(k) > (below ? copyEnd : need);
            };
            let k = Math.min((x1 - xLoad) / (VAN.long * r), 1.4);
            while (k > .34 && !clears(k)) k -= .01;
            van = k * r; roofAt = ground - roofOf(k);
            setDate(below ? 240 * r : roofAt - heroFrom - 12 * r);
        }

        const place = (name, left, { wide, tall }) => `<i class="${name}" style="left:${n(left - edge)}px;top:${n(ground - (tall - UNDER) * van)}px;width:${n(wide * van)}px;height:${n(tall * van)}px"></i>`;
        let art1 = `<div style="left:${n(edge)}px;overflow:hidden">${place('house', xLoad - HOUSE.door * van, HOUSE)}${place('truck', xLoad - VAN.tail * van, VAN)}</div>`;
        art1 += `<i class="ground" style="left:${n(edge)}px;right:0;top:${n(ground - 2.6 * r)}px;height:${n(21 * r)}px;bottom:auto"></i>`;

        turn = 11;
        let d = '', portFits = false;
        // Where the house runs off the drawing, the break line that says it goes on
        if (xLoad - HOUSE.wide * van < edge) {
            const mid = narrow ? ground - 118 * van : ground - 150 * van, zig = narrow ? .55 * r : r;
            d += line(`M${n(edge)} ${n(roofAt - 2 * r)}V${n(mid - 9 * zig)}l${n(-5 * zig)} ${n(5 * zig)}l${n(10 * zig)} ${n(8 * zig)}l${n(-5 * zig)} ${n(5 * zig)}V${n(ground + 17 * r)}`, .8 * r);
        }
        if (!answer) {
            // Nothing measured yet: the line has its ticks and no numbers
            d += rule(x0 - 10 * r, base, x1 + 10 * r, base, 1.4 * r, 2 * r);
            for (let i = 0; i <= 24; i++) { const at = x0 + (x1 - x0) * i / 24; d += line(`M${n(at)} ${n(base - (6 + chance() * 1.6) * r)}V${n(base + (5.6 + chance() * 2.4) * r)}`, .8 * r); }
        }
        else d += dimensions();
        art.set(crt, 'data-port', portFits ? '' : null);
        const all = art1 + svg(d, 'dimensions');
        if (all !== drawn) plan.innerHTML = drawn = all;

        function dimensions() {
            const raw = step.raw, fine = .8 * r, center = `stroke-dasharray:${n(15 * r)} ${n(3 * r)} ${n(3 * r)} ${n(3 * r)}`;
            const vertical = (at, from, to, wide = fine, more = '') => line(`M${n(at)} ${n(from)}V${n(to)}`, wide, more);
            let out = vertical(xLoad, Math.max(roofAt, ground - 232 * van) - 4 * r, transitAt + 9 * r, fine, center);
            // The RDD line rises to the bumper when the van reaches it
            const reach = narrow || xLoad + VAN.long * van > x1 - 30 * r;
            out += vertical(x1, reach ? Math.max(ground - (narrow ? 70 : 140) * van, copyEnd + 4 * r) : ground - 26 * r, transitAt + 9 * r, fine, center);
            out += rule(x0 - 10 * r, base, x1 + 10 * r, base, 1.4 * r, 2 * r);

            // Each day: its tick, and a hatched stretch under days nobody works
            const start = new Date(answer.load), size = limit(day * .56 / r, 12, 17), discs = [];
            start.setDate(start.getDate() - load);
            const has = (i, name) => cells[i]?.classList.contains(name);
            let shift = 0;
            cells.forEach((cell, i) => {
                const at = x(i), off = has(i, 'off'), marked = has(i, 'load') || has(i, 'due') || has(i, 'pack');
                out += vertical(at, base - (6 + chance() * 1.6) * r, base + (off ? .6 : 5.6 + chance() * 2.4) * r, marked ? 2.4 * r : fine);
                if (off && !has(i - 1, 'off')) {
                    let to = i;
                    while (has(to + 1, 'off')) to++;
                    const a = Math.max(x0 - 10 * r, at - day * .42), b = Math.min(x1, x(to) + day * .42);
                    out += line(hatch(a, b, base + 9 * r, 8 * r, 4.4 * r), fine, 'stroke:var(--weekend)') + line(`M${n(a)} ${n(base + 9.5 * r)}H${n(b)}`, fine, 'stroke:var(--weekend)');
                }
                const circle = (y, radius, more = '', aside = 0) => `<circle cx="${n(at + aside)}" cy="${n(y)}" r="${n(radius * r)}" ${more}/>`;
                if (has(i, 'load')) { out += circle(numbers, 16, 'class="disc"'); discs.push([at, 16]); }
                if (has(i, 'due')) { out += circle(numbers, 19, 'class="disc"') + circle(numbers, 22.5, `style="stroke:var(--disc)" stroke-width="${n(1.6 * r)}"`); discs.push([at, 22.5]); }
                if (has(i, 'pack') && has(i, 'load')) out += circle(numbers, 20, `stroke-width="${n(1.4 * r)}"`);
                else if (has(i, 'pack')) {
                    // No room beside the pickup disc: it stands aside, with a leader to its day
                    const radius = limit(day * .36 / r + 3, 13, 15), room = (16 + radius + 4) * r;
                    if (xLoad - at < room) { shift = xLoad - room - at; out += line(`M${n(at + shift)} ${n(numbers + radius * r)}L${n(at)} ${n(base - 7 * r)}`, fine); }
                    out += circle(numbers, radius, `stroke-width="${n(1.4 * r)}"`, shift);
                    discs.push([at + shift, radius]);
                }
            });
            // Every number while they fit, else only Mondays. None that would touch a disc
            const dense = day < size * 1.55 * r;
            cells.forEach((cell, i) => {
                if (cell.matches('.load, .due, .pack')) return;
                const date = new Date(start);
                date.setDate(date.getDate() + i);
                cell.classList.toggle('quiet', dense && date.getDay() !== 1 || discs.some(([at, radius]) => Math.abs(at - x(i)) < (radius + size * .62 + 3) * r));
            });

            // The pickup spread
            const from = x(step.first), to = x(step.first + Math.round((answer.latest - answer.earliest) / 864e5));
            out += vertical(from, base + 9 * r, spreadAt + 6 * r, .6 * r) + vertical(to, base + 9 * r, spreadAt + 6 * r, .6 * r);
            out += line(from < xLoad && to > xLoad ? `M${n(from)} ${n(spreadAt)}H${n(xLoad - 4 * r)}M${n(xLoad + 4 * r)} ${n(spreadAt)}H${n(to)}` : `M${n(from)} ${n(spreadAt)}H${n(to)}`, fine) + arrow(from, spreadAt, -1) + arrow(to, spreadAt, 1);

            // Transit time, from pickup to the day it ends. Alaska's port days are its last stretch, drawn as water
            const words = half - 9 * r;
            if (transitDrop) half = 0;
            const port = answer.portDays ? xDue - answer.portDays * day : xDue;
            const middle = port - xLoad > half * 2 + 50 * r || port === xDue ? (xLoad + (transitDrop ? xDue : port)) / 2 : xLoad + 30 * r + half;      // too short to hold the words: they start in it
            const solid = (a, b) => b - a > 1 ? line(`M${n(a)} ${n(transitAt)}H${n(b)}`, 1.4 * r) : '';
            out += solid(xLoad, Math.min(port, middle - half)) + solid(middle + half, port) + arrow(xLoad, transitAt, -1, 14, 2.9) + arrow(xDue, transitAt, 1, 14, 2.9);
            // Broken off where the words of the RDD stand across it
            out += step.tight && xDue < x1 ? vertical(xDue, base + 10 * r, wordsAt - 2 * r, .6 * r) + vertical(xDue, transitAt - 10 * r, transitAt + 9 * r, .6 * r) : vertical(xDue, base + 10 * r, transitAt + 9 * r, .6 * r);
            if (port < xDue) {
                let wave = '', at = port > middle ? Math.max(port, middle + half) : port;
                const stop = xDue - 13 * r, water = (a, b) => { const count = Math.max(1, Math.round((b - a) / (13 * r))), one = (b - a) / count / 4; wave += `M${n(a)} ${n(transitAt)}` + `q${n(one)} ${n(-4 * r)} ${n(one * 2)} 0t${n(one * 2)} 0`.repeat(count); };
                if (at < middle - half) { water(at, middle - half); at = middle + half; } else at = Math.max(at, port > middle ? at : middle + half);
                if (stop > at) water(at, stop);
                out += line(wave, 1.4 * r) + vertical(port, base + 10 * r, wordsAt - 2 * r, .6 * r) + (Math.abs(port - middle) > half ? vertical(port, wordsAt + wordsTall + 2 * r, transitAt + 9 * r, .6 * r) : '');     // broken off where there are words
                const label = Math.max((port + xDue) / 2, port > middle ? 0 : middle + half + portName);
                put('--port-at', 'left', label);
                portFits = label + portName < xDue + 4 * r && label - portName > middle + half - 6 * r;
            }
            // Moved off a weekend or holiday: the last step is a stretch of its own
            if (x1 - xDue > 1) {
                const up = transitAt - 5 * r, down = transitAt + 5 * r, small = spreadAt - 2 * r;
                out += line(hatch(xDue, x1, down, 10 * r, 5 * r), fine) + line(`M${n(xDue)} ${n(up)}H${n(x1)}M${n(xDue)} ${n(down)}H${n(x1)}`, fine);
                out += line(`M${n(xDue)} ${n(small)}H${n(x1 - 4 * r)}`, fine) + arrow(x1 - r, small, 1, Math.min(11, day / r * .6)) + `<circle class="solid" cx="${n(xDue)}" cy="${n(small)}" r="${n(2.4 * r)}"/>`;
            }
            put('--strip', 'left', x0 - day / 2); set('--strip-wide', x1 - x0 + day); put('--numbers', 'top', numbers); set('--number', size * r); set('--pack-shift', shift);
            put('--load', 'left', xLoad); put('--words', 'top', wordsAt); put('--rdd-words', 'top', wordsAt + step.rdd); if (!narrow) set('--notes-top', wordsAt + step.notes);
            put('--transit', 'top', transitAt + transitDrop); put('--transit-at', 'left', transitDrop ? limit(middle, words + 4 * r, W - words - 4 * r) : middle);
            put('--pack-at', 'left', narrow ? 8 * r : Math.max(edge, Math.min(x(step.first), xLoad - 14 * r - spread.offsetWidth))); put('--pack-top', 'top', step.pack);
            return out;
        }
        if (!answer && !narrow) set('--notes-top', wordsAt);
    }


    /* ---------- */

    let answer = null;
    function draw() {
        rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
        const before = narrow, lettered = here && Boolean(rows);
        narrow = innerWidth < 960;
        if (before !== narrow) { plan.style.height = ''; ['--notes-wide', '--notes-left', '--notes-top', '--spread', '--pack-wide'].forEach(name => art.set(crt, name, null)); }
        art.set(crt, 'data-drawn', '');
        art.set(hero, 'data-lettered', lettered ? '' : null);
        letters.hidden = Boolean(rows) && !here;       // the plain date stands there until the letters have loaded
        if (!lettered) hero.querySelectorAll('.rdd :is(span, b)').forEach(item => ['font-size', 'left', 'top'].forEach(name => art.set(item, name, null)));
        // On a desktop the ruled lines depend on nothing the drawing changes, and measuring first saves the browser work
        if (!narrow) drawRules();
        drawPlan(answer);
        if (narrow) drawRules();
    }

    /* The message has a sheet of a fixed size on a desktop, so nothing jumps when another one is chosen. A short one is
       written larger, and one with room to spare gets more room between its lines */
    function spaceMessage() {
        const text = el('message-text'), words = text.textContent, short = words.length < 130 && words.split('\n').length < 6;
        art.set(text, 'data-short', short && innerWidth >= 960 ? '' : null);
        if (short || innerWidth < 960) return art.set(text, '--leading', null);
        const all = document.createRange(), style = getComputedStyle(text), size = parseFloat(style.fontSize);
        all.selectNodeContents(text);
        const lines = Math.round(all.getBoundingClientRect().height / parseFloat(style.lineHeight));
        art.set(text, '--leading', String(limit(Math.floor((text.clientHeight - 6 * rem) / lines / size * 100) / 100, 1.15, 1.3)));
    }
    function load() {
        here = false;
        art.pictures(['letters-big', 'letters-small'], ok => { here = ok; if (crt && shown !== null) draw(); });
    }

    Art.style('blueprint', {
        enter(kit) {
            art = kit;
            crt = document.querySelector('.crt');
            hero = crt.querySelector('.hero');
            shown = ruled = drawn = dated = answer = rows = null;
            rules = art.add(document.querySelector('.device'), 'div', 'rules');
            plan = art.add(crt.querySelector('.order'), 'div', 'plan', hero);
            letters = art.add(hero, 'div', 'letters');
            pen = art.add(hero, 'i', 'pen');
            load();
            const redraw = () => { if (shown !== null) draw(); };
            art.watch(crt, redraw);
            art.watch(document.querySelector('.fields'), redraw);
            art.watch(el('message-text'), spaceMessage);
            const written = new MutationObserver(spaceMessage);      // another message was chosen, or its words were changed
            written.observe(el('message-text'), { childList: true, characterData: true, subtree: true });
            art.undo(() => written.disconnect());
            document.fonts.ready.then(() => { if (rules.isConnected) redraw(); });
        },
        date(now, fresh) {
            const before = shown;
            answer = now;
            letter(now);
            // The same date again stays as it is, and the drawing is only redone where it differs
            const change = Boolean(now) && shown !== before && (fresh || Boolean(before)) && art.moving();
            if (change) crt.classList.remove('drawing');
            draw();
            if (!change) return;
            void crt.offsetWidth;       // restarts the animation
            crt.classList.add('drawing');
            clearTimeout(timer);
            timer = setTimeout(() => crt.classList.remove('drawing'), 450);
        },
        look() { ruled = drawn = dated = null; load(); draw(); },
        leave() {
            clearTimeout(timer);
            crt.classList.remove('drawing');
            el('notes').classList.remove('aside');
            document.querySelectorAll('#route-days .quiet').forEach(cell => cell.classList.remove('quiet'));
        }
    });
})();
