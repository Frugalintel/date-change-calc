/* BLUEPRINT: rules the lines of the sheet, letters the date, and draws the trip to scale: the house, the walk board,
   and a dimension line from the pickup to the RDD with the moving van standing over it. css/art/blueprint.css does the rest. How a style's script works is in js/art.js.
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
    const ROAD = .76;           // the most of the way that the van may take up, so there is road for it to drive
    const PEN = { wide: 343, tall: 98 };

    let art, crt, hero, rules, plan, letters, pen, vehicle, shown, ruled, drawn, carried, dated, rem, here, timer;
    let narrow = false;         // a phone or tablet, where the page is one column
    let inked = false;          // the picture of worn ink is here
    let grown = false;          // the drawing needs a taller page than the window
    const phone = matchMedia('(max-width: 36.99rem)');      // where the van is drawn with fewer lines, in the css too
    const desktop = matchMedia('(min-width: 60rem)');       // the same words as in the css: a rem there is the browser's own letter size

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
    // The ink skips where the paper has hollows: every line is drawn with a picture of worn ink, and with plain ink until that is here
    const ink = () => inked ? `<defs><pattern id="drawing-ink" patternUnits="userSpaceOnUse" width="${128 * rem}" height="${128 * rem}" patternTransform="rotate(27)"><rect width="100%" height="100%" fill="var(--line-ink)" opacity=".2"/><image href="images/art/blueprint/${art.color()}/ink.webp?v=${VERSION}" width="${128 * rem}" height="${128 * rem}"/></pattern></defs>` : '';
    const svg = (inside, name = '') => `<svg class="${name}"><g style="stroke:${inked ? 'url(#drawing-ink)' : 'var(--line-ink)'}">${inside}</g></svg>`;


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
            // On a tall window the schedule goes on with blank rows, down to Settings
            const tall = lamps[0].b - lamps[0].t, end = at('.settings-button').t - 10 * r;
            let last = rows.at(-1);
            const blank = Math.floor((end - last) / tall);
            for (let i = 0; i < blank; i++) under(last += tall, i === blank - 1 ? 1 : .6);
            if (rows.length === lamps.length) d += rule(lamps[0].l + 36 * r, lamps[0].t, lamps[0].l + 36 * r, last, .6 * r);
        }
        // Places for the two Alaska areas: dashed while they are only a possibility, solid for the one that counts
        const alaska = document.body.dataset.alaska === 'on';
        device.querySelectorAll('.region').forEach(region => {
            if (!region.offsetWidth) return;        // on a phone they are there only when Alaska is on
            const b = at(region), chosen = alaska && region.querySelector('input').checked;
            d += chosen ? box(b.l, b.t, b.r, b.b, 2 * r, 2 * r) : `<g stroke-dasharray="${n(5 * r)} ${n(3 * r)}"${alaska ? '' : ' opacity=".8"'}>${box(b.l, b.t, b.r, b.b, 1 * r, 1.5 * r)}</g>`;
        });
        // A box round Check RDDs and one round Settings
        for (const key of [...device.querySelectorAll('.settings-button')].map(at)) d += box(key.l - 3 * r, key.t - 3 * r, key.r + 3 * r, key.b + 3 * r, 1 * r, (narrow ? .8 : 2) * r);
        const all = svg(d).replace('<g', `${ink()}<g`);
        if (all !== ruled) rules.innerHTML = ruled = all;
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
        const old = (shown || '').split(' '), before = [old[0], `${old[1]} ${old[2]}`, old[3]];
        shown = text;
        rows = dated = null;
        letters.replaceChildren();
        if (!text) return;
        const [weekday, month, day, year] = text.split(' ');
        const now = [weekday, `${month} ${day}`, year];
        rows = [word(now[0], 'small'), word(now[1], 'big'), word(now[2], 'small')];
        // Only letters that are not the same as before are filled in again
        let i = 0;
        rows.forEach((row, k) => {
            const was = (before[k] || '').replace(' ', ''), is = now[k].replace(' ', '');
            row.list.forEach((item, at) => {
                if (is[at] !== was[at]) { item.el.classList.add('new'); item.el.style.setProperty('--i', i++); }
                letters.append(item.el);
            });
        });
    }
    function setRow(row, size, left, top) {
        row.list.forEach(item => {
            const { width, height, edge } = LETTERS[item.set], px = value => `${n(value * size / 100)}px`;
            Object.assign(item.el.style, { left: `${n(left + item.left * size / 100)}px`, top: `${n(top - edge * size / 100)}px`, width: px(item.room), height: px(item.row), backgroundSize: `${px(width)} ${px(height)}`, backgroundPosition: `${px(-item.x)} ${px(-item.y)}` });
        });
    }

    // How wide words are in the page's own font, for letters one pixel high
    function plainWide(text) {
        const pen = document.createElement('canvas').getContext('2d');
        pen.font = `600 100px ${getComputedStyle(hero).fontFamily}`;
        return pen.measureText(text).width / 100;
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
            // Up to the year, or to the comma that hangs down from the line above
            room = right ? yearLeft - 8 * r : Math.min(wide, (rows[1].list.at(-1).left + LETTERS.big.edge) * big / 100 - 6 * r);
            /* The real date lies under the letters, and stands in for them until they are here. Its sizes are handed to the css,
               because print has the same page without this style. The plain letters are wider, so they may have to be smaller */
            const real = (name, text, size, room, left, top, from = 0) => {
                const font = here ? size : Math.min(size / .7, room / plainWide(text));
                if (!here) top += size - .85 * font;        // on the same line as the letter would stand
                [['size', font], ['left', left], ['top', top - from]].forEach(([part, value]) => art.set(hero, `--${name}-${part}`, `${n(value)}px`));
                return top;
            };
            const [weekday, month, day, year] = shown.split(' ');
            real('weekday', weekday, small, wide, 0, first);
            const dateTop = real('date', `${month} ${day}`, big * .95, wide, 0, second);
            real('year', year, small, yearWide, right ? yearLeft : 0, third, dateTop);      // it is inside the date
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

    // An open box, 48 wide and 36 high
    const openBox = (x, y, r) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(r)})">${line('M8 14V36H40V14Z', 1.8)}${line('M8 14L1 8L7 2L13 8ZM40 14L47 8L41 2L35 8ZM13 8H35', 1.3)}${line('M21 14V20H27V14M28 33H37M30.5 31V25M34.5 31V25M29 27L30.5 25L32 27M33 27L34.5 25L36 27', .8)}</g>`;

    // The house at the RDD, of the same hand. `x` is its middle, and its door is lit when the van is there (.trip-arrival)
    const goal = (x, y, r) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(r)})">${line('M-17 15V36H17V15', 1.8)}${line('M-23 19L0 0L23 19M9 7.5V1H14V11.5', 1.6)}${line('M-5 36V20H5V36M-13 21H-8.5V26.5H-13ZM8.5 21H13V26.5H8.5Z', 1.1)}</g>`;

    /* The van for phones, where the full drawing would be a gray haze: the same outline in the same place, with a few large
       things in it. In units of its picture, 2 to the drawing's one, so it is laid over the picture of the large van. The lines
       keep their weight on every phone. No arcs here: every number is made smaller by the same factor */
    const VAN_BODY = 'M34 48H1240V338H976V404H370V350H34Z', VAN_LINES = 'M1298 360V122C1300 84 1336 68 1388 68C1450 70 1500 104 1532 142L1570 228C1640 234 1700 244 1720 262C1732 280 1732 310 1734 350M1704 376H1754V418H1704ZM1080 362H1556M1556 392C1560 346 1590 326 1633 326C1676 326 1706 346 1712 372M38 352V410M1277 60V360';
    // What is in it: the outer edge of each thing, the lines on them, and what is only lines
    const VAN_LOAD = 'M66 204L80 150H108L122 204ZM146 236H248V350H146ZM282 118H354V350H282ZM420 160H514V252H540V404H394V252H420ZM626 116H698V208H706V404H618V208H626ZM758 196H842V288H860V404H740V288H758ZM892 130H944V404H892ZM994 130H1056V338H994ZM1104 130H1180V232H1194V338H1090V232H1104ZM1454 218V160H1500L1530 218Z';
    const VAN_PARTS = 'M282 188H354M282 260H354M420 252H514M394 326H540M626 208H698M618 284H706M758 288H842M740 342H860M800 288V398M892 236H944M1104 232H1180M1436 360V138H1526M1350 368H1464V426H1350ZM1562 156V208M392 436H662M905 408V458', VAN_LOOSE = 'M94 204V346M158 188L186 138H212L236 188M204 124H216L212 138';
    const VAN_WHEELS = [142, 259, 1149, 1265, 1633];
    function plainVan(van) {
        if (van <= 0) return '';        // a window next to nothing wide
        const k = van / 2, at = path => path.replace(/[\d.]+/g, value => n(value * k)), ring = (x, y, r, wide) => `<circle cx="${n(x * k)}" cy="${n(y * k)}" r="${n(r * k)}" stroke-width="${wide}"/>`;
        const fine = 1.3, bold = 1.6;       // in pixels, on every phone
        return `<svg><path class="inside" d="${at(VAN_BODY + VAN_LOAD)}"/><g class="loose">${line(at(VAN_LOOSE), fine)}${ring(158, 188, 28, fine)}${ring(236, 188, 28, fine)}</g>`
            + `<g>${line(at(VAN_LOAD + VAN_PARTS), fine)}${ring(1142, 282, 24, fine)}${line(at(VAN_BODY + VAN_LINES), bold)}${VAN_WHEELS.map(x => ring(x, 410, 47, bold) + ring(x, 410, 12, bold)).join('')}</g></svg>`;
    }

    function drawPlan(answer) {
        const r = rem, sheet = crt.getBoundingClientRect(), W = narrow ? plan.clientWidth : sheet.width;
        let H = sheet.height, from = { left: 0, top: 0 };       // on a phone the drawing has its place in the column, and `from` is where
        const set = (name, value) => art.set(crt, name, `${n(value)}px`), put = (name, side, value) => set(name, from[side] + value);
        const setNotes = (wide, left) => { art.set(notes, '--notes-wide', `${n(wide)}px`); art.set(notes, '--notes-left', `${n(left)}px`); };
        const edge = narrow ? 0 : 14 * r, close = narrow ? 0 : limit((H / r - 600) / 170, 0, 1);          // a short window has everything closer together

        // Across: the pickup where the walk board ends, the RDD at the right. The van stands at one or the other, with road between
        const left = (narrow ? 9 : 22) * r, x1 = W - (narrow ? 26 : 34) * r, [, season, spread] = [...document.querySelectorAll('.stats > div')], notes = el('notes');
        // Measured before anything is moved, so the browser lays the page out once and not at every line
        const factsWide = Math.max(season.offsetWidth, spread.offsetWidth), [packWide, loadWide, rddWide] = [...document.querySelectorAll('.trip-stop')].map(stop => stop.offsetWidth), daysWide = answer ? plainWide(el('trip-days').textContent) : 0;
        const xLoad = narrow ? limit(W * .25, packWide + 18 * r, 200 * r) : limit(W * .3, 200 * r, 240 * r), span = x1 - xLoad;
        // The length stands in the dimension line, smaller if it has to be. Where it still doesn't fit it goes under the line
        const size = limit((span - (narrow ? 80 : 90) * r) / (daysWide || 1), (narrow ? 14 : 16) * r, (narrow ? 17 : 23) * r), half = daysWide * size / 2 + (narrow ? 6 : 10) * r, home = (narrow ? .75 : 1.15) * r, stop = answer ? 23 * home + 4 * r : 9 * r, under = half * 2 + stop + (narrow ? 30 : 40) * r > span + 1, room = span - stop - 8 * r;
        const drop = under ? Math.ceil(daysWide * size / (room * .86)) * size * 1.25 + (narrow ? 2 : 0) * r : 0;

        // Down: the ground, the dimension line with the box at its start, the names and dates, the facts
        const lineAt = (narrow ? 34 : 38 + 8 * close) * r, wordsFrom = lineAt + (narrow ? 22 : 26 + 4 * close) * r + drop;
        let ground, wordsAt, wordsTall = 0, across = null, rddDrop = 0, notesFrom = 0, van, roofAt, copyEnd = 0;
        const roofOf = k => Math.max(roof((xLoad - edge) / k / r), VAN.top) * k * r;
        if (narrow) placeNarrow(); else placeWide();
        const base = ground + lineAt;

        /* A phone or tablet: from the roof down, as large as the page is wide. The season, the spread and the notes stand
           below the drawing, in css. */
        function placeNarrow() {
            van = Math.min(span * ROAD / VAN.long, r);
            roofAt = 5 * r;
            ground = roofAt + roofOf(van / r);
            wordsAt = ground + wordsFrom;
            wordsTall = answer ? document.querySelector('.trip-rdd').offsetHeight : 0;
            H = answer ? wordsAt + wordsTall + 6 * r : ground + lineAt + 14 * r;
            setDate(0);
            plan.style.height = `${n(H)}px`;
            from = { left: plan.offsetLeft, top: plan.offsetTop };
        }

        // A desktop: from the bottom of the sheet up. The words say how much room they need, and the van takes what is left
        function placeWide() {
            const words = item => item.getBoundingClientRect();
            const copy = words(el('copy-dates')), messageLeft = words(document.querySelector('.message')).left - sheet.left, below = words(document.querySelector('.types')).top - sheet.top > 60 * r;
            copyEnd = copy.bottom - sheet.top + 6 * r;
            if (answer) {
                const beside = span - 40 * r - Math.max(factsWide, loadWide + 11 * r), down = 42 * r;       // the season and the spread have a row each, under the pickup
                // On the notes themselves, because these are measured several times: on the whole panel every line would be worked out again
                const lay = ({ wide, left }) => setNotes(wide, left);
                /* The notes: beside the RDD, on rows of their own under the facts, or under everything. Where they take the least
                   height, and in this order if it is the same */
                const places = [
                    { name: 'beside', wide: beside, left: x1 - 11 * r - beside, from: 20 * r, ok: beside >= Math.max(rddWide, 170 * r) },
                    { name: 'under', wide: span - 22 * r, left: xLoad + 11 * r, from: down + 20 * r, ok: span > 240 * r },
                    { name: 'across', wide: x1 - left - 11 * r, left, from: down + 20 * r, ok: true, cost: (H > 800 * r ? 22 : 8) * r }
                ].filter(place => place.ok);
                let best = null;
                if (notes.hidden) best = { from: 0, tall: 0 };
                else {
                    for (const place of places) { lay(place); place.tall = notes.offsetHeight; if (!best || place.from + place.tall + (place.cost || 0) < best.from + best.tall - 6 * r) best = place; }
                    lay(best);
                }
                // No room for the RDD beside the pickup: then it goes under the season, or under the spread too
                rddDrop = loadWide + rddWide + 40 * r > span ? down + (factsWide + rddWide + 40 * r > span ? 20 * r : 0) : 0; notesFrom = Math.max(best.from, rddDrop + 20 * r);
                wordsTall = Math.max(57 * r, rddDrop + 20 * r, notesFrom + best.tall);
                if (best.name === 'across') across = [notesFrom - 2 * r, notesFrom + best.tall + 2 * r];
            } else { setNotes(W * .6, edge); wordsTall = 57 * r; }
            wordsAt = H - (21 + 4 * close) * r - wordsTall; ground = wordsAt - wordsFrom;

            /* How large the van can be: from the pickup line to the RDD, clear of the message and the Copy scale, and low
               enough to leave the date a good size */
            const heroFrom = hero.offsetTop, need = heroFrom + least() + 14 * r;
            const clears = k => {
                if (ground < copyEnd) return false;         // the RDD's line would lie under Copy
                if (x1 > messageLeft - 4 * r && ground - VAN.cab * k * r < copyEnd) return false;
                if (x1 - (VAN.long - VAN.trailer) * k * r > messageLeft - 4 * r && ground - VAN.top * k * r < copyEnd) return false;
                return ground - roofOf(k) > (below ? copyEnd : need);
            };
            let k = Math.min(span * ROAD / (VAN.long * r), 1.4);
            while (k > .31 && !clears(k)) k -= .01;
            if (!clears(k)) {
                // Larger text, or a small window with many notes: the page gets longer, and nothing is covered
                const output = crt.parentElement, before = ground;
                const grow = () => { while (!clears(k) && ground < before + 900 * r) ground += 2 * r; };
                grow();
                if (ground - before > 24 * r) { k = .36; grow(); }      // if it has to scroll anyway, the van need not be that small
                const more = Math.ceil(ground - before);
                ground = before + more; wordsAt += more; H += more;
                art.set(output, '--drawing-least', `${n(parseFloat(getComputedStyle(output).gridTemplateRows.split(' ').at(-1)) + more)}px`);
                grown = true;
            }
            van = k * r; roofAt = ground - roofOf(k);
            setDate(below ? 240 * r : roofAt - heroFrom - 12 * r);
        }

        const place = (name, left, { wide, tall }) => `<i class="${name}" style="left:${n(left - edge)}px;top:${n(ground - (tall - UNDER) * van)}px;width:${n(wide * van)}px;height:${n(tall * van)}px"></i>`;
        let art1 = `<div style="left:${n(edge)}px;overflow:hidden">${place('house', xLoad - HOUSE.door * van, HOUSE)}${answer ? '' : place('truck', xLoad - VAN.tail * van, VAN).replace('></i>', `>${phone.matches ? plainVan(van) : ''}</i>`)}</div>`;
        art1 += `<i class="ground" style="left:${n(edge)}px;right:0;top:${n(ground - 2.6 * r)}px;height:${n(21 * r)}px;bottom:auto"></i>`;

        const small = answer && phone.matches ? plainVan(n(van)) : '';         // --van is rounded like this too
        if (small !== carried) vehicle.innerHTML = carried = small;

        turn = 11;
        let d = '';
        // Where the house runs off the drawing, the break line that says it goes on
        if (xLoad - HOUSE.wide * van < edge) {
            const mid = narrow ? ground - 118 * van : ground - 150 * van, zig = narrow ? .55 * r : r;
            d += line(`M${n(edge)} ${n(roofAt - 2 * r)}V${n(mid - 9 * zig)}l${n(-5 * zig)} ${n(5 * zig)}l${n(10 * zig)} ${n(8 * zig)}l${n(-5 * zig)} ${n(5 * zig)}V${n(ground + 17 * r)}`, .8 * r);
        }
        d += dimensions();
        const all = art1 + svg(d, 'dimensions');
        if (all !== drawn) plan.innerHTML = drawn = all;

        function dimensions() {
            const fine = .8 * r, center = `stroke-dasharray:${n(15 * r)} ${n(3 * r)} ${n(3 * r)} ${n(3 * r)}`, end = answer ? wordsAt + wordsTall + (narrow ? 0 : 4 * r) : base + 12 * r;
            const vertical = (at, from, to) => line(`M${n(at)} ${n(from)}V${n(to)}`, fine, center), solid = (a, b) => line(`M${n(a)} ${n(base)}H${n(b)}`, 1.4 * r);
            const top = Math.max(roofAt, ground - 232 * van) - 4 * r, middle = (xLoad + x1 - stop) / 2;
            // The pickup at the walk board and the RDD at the bumper. Not through the notes, nor through a long length under the line
            const down = (at, last) => answer && under && at === x1 ? vertical(at, last, base - 21 * home) : answer && at === x1 ? vertical(at, last, base - 21 * home) + vertical(at, base + 19 * home, across ? wordsAt + across[0] : end) + (across ? vertical(at, wordsAt + across[1], Math.max(end, wordsAt + across[1])) : '') : across ? vertical(at, last, wordsAt + across[0]) + vertical(at, wordsAt + across[1], Math.max(end, wordsAt + across[1])) : vertical(at, last, end);
            let out = down(xLoad, top) + down(x1, Math.max(ground - (narrow ? 90 : 150) * van, copyEnd + 4 * r));
            // From the pickup to the RDD
            out += (answer && !under ? solid(xLoad, middle - half) + solid(middle + half, x1 - stop) : solid(xLoad, x1 - stop)) + arrow(x1 - stop, base, 1, 14, 2.9);
            out += `<circle class="disc" cx="${n(xLoad)}" cy="${n(base)}" r="${n(4.5 * r)}"/>`;
            if (!answer) return out + `<circle cx="${n(x1)}" cy="${n(base)}" r="${n(8 * r)}" stroke-width="${n(1.4 * r)}"/>`;
            out += goal(x1, base - 19 * home, home);
            // Before that the open box, waiting for the pickup
            const open = (narrow ? 1 : 1.2) * r;
            if (answer.pack) out += openBox(left, base - 19 * open, open) + line(`M${n(left + 55 * open)} ${n(base)}H${n(xLoad - 9 * r)}`, 1.2 * r, `stroke-dasharray:${n(6 * r)} ${n(4 * r)}`);

            // Where the page's own words and the van go. The trip lies over the drawing, from the roof down
            const at = (name, value) => put(name, 'top', value);
            put('--trip-left', 'left', 0); at('--trip-top', roofAt); set('--trip-wide', W); set('--trip-tall', H - roofAt);
            set('--van', van); set('--ground', ground - roofAt); set('--line', base - roofAt); set('--stops', wordsAt - roofAt); set('--rdd-drop', rddDrop);
            set('--pack-at', left); set('--load-at', xLoad); set('--road', span); set('--right', W - x1);
            set('--length', size); set('--length-at', middle + (under ? 4 * r : 0)); set('--length-wide', room); set('--home', home); art.set(crt, 'data-under', under ? '' : null);
            at('--words', wordsAt); put('--load', 'left', xLoad); 
            if (!narrow) set('--notes-top', wordsAt + notesFrom);
            return out;
        }
        if (!answer && !narrow) set('--notes-top', wordsAt);
    }


    /* ---------- */

    let answer = null;
    function draw() {
        rem = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
        const before = narrow, lettered = here && Boolean(rows);
        narrow = !desktop.matches;
        if (before !== narrow) { plan.style.height = ''; ['--notes-top'].forEach(name => art.set(crt, name, null)); ['--notes-wide', '--notes-left'].forEach(name => art.set(el('notes'), name, null)); }
        art.set(crt, 'data-drawn', '');
        art.set(hero, 'data-lettered', lettered ? '' : null);
        art.set(hero, 'data-laid', rows ? '' : null);
        letters.hidden = Boolean(rows) && !here;       // the plain date stands there until the letters have loaded
        // On a desktop the ruled lines depend on nothing the drawing changes, and measuring first saves the browser work.
        // Not so on a phone, or when the drawing needed a taller page
        const first = !narrow && !grown;
        if (first) drawRules();
        if (grown) art.set(crt.parentElement, '--drawing-least', null);
        grown = false;
        drawPlan(answer);
        if (!first || grown) drawRules();
    }

    /* The message has a sheet of a fixed size on a desktop, so nothing jumps when another one is chosen. A short one is
       written larger, and one with room to spare gets more room between its lines */
    function spaceMessage() {
        const text = el('message-text'), words = text.textContent, short = words.length < 130 && words.split('\n').length < 6;
        art.set(text, 'data-short', short && desktop.matches ? '' : null);
        const all = document.createRange(), box = text.getBoundingClientRect(), style = getComputedStyle(text), size = parseFloat(style.fontSize);
        all.selectNodeContents(text);
        // The stamp lies beside a short first line, such as "Hello,". A long one leaves no room for it, and the button says the same
        art.set(text, 'data-full', !short && desktop.matches && [...all.getClientRects()].some(line => line.top < box.top + 28 * rem && line.right > box.right - 100 * rem) ? '' : null);
        art.set(text, 'data-long', null);
        if (short || !desktop.matches) return art.set(text, '--leading', null);
        const lines = Math.round(all.getBoundingClientRect().height / parseFloat(style.lineHeight));
        art.set(text, '--leading', String(limit(Math.floor((text.clientHeight - 6 * rem) / lines / size * 100) / 100, 1.15, 1.3)));
        // A wording of the visitor's own can be longer than the sheet. Then it scrolls, and ends above the agent button
        if (text.scrollHeight > text.clientHeight + 2) art.set(text, 'data-long', '');
    }
    function load() {
        here = inked = false;
        const again = () => { if (crt && shown !== null) draw(); };
        art.pictures(['ink'], ok => { inked = ok; again(); });        // first, because the lines under the date are ruled once, with the letters
        art.pictures(['letters-big', 'letters-small'], ok => { here = ok; again(); });
    }

    Art.style('blueprint', {
        enter(kit) {
            art = kit;
            crt = document.querySelector('.crt');
            hero = crt.querySelector('.hero');
            shown = ruled = drawn = carried = dated = answer = rows = null;
            grown = false;
            rules = art.add(document.querySelector('.device'), 'div', 'rules');
            plan = art.add(crt.querySelector('.order'), 'div', 'plan', hero);
            letters = art.add(hero, 'div', 'letters');
            pen = art.add(hero, 'i', 'pen');
            vehicle = art.add(document.querySelector('.trip-vehicle'), 'div', 'small-van');
            load();
            const redraw = () => { if (shown !== null) draw(); };
            art.watch(crt, redraw);
            art.watch(document.querySelector('.fields'), redraw);
            art.watch(el('message-text'), spaceMessage);
            const written = new MutationObserver(spaceMessage);      // another message was chosen, or its words were changed
            written.observe(el('message-text'), { childList: true, characterData: true, subtree: true });
            art.undo(() => written.disconnect());
            document.fonts.ready.then(() => { dated = null; if (rules.isConnected) redraw(); });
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
        }
    });
})();
