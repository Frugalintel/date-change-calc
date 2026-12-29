/* LEADED GLASS: the date panel, where every letter is cut from colored glass, and a few measurements for the layout.
   css/art/glass.css does the rest. How a style's script works is in js/art.js. */
(() => {
    /* The letters are two pictures, each letter already leaded, with the glass inside its openings. For each one:
       where it is (left, top, width, height, two pixels to the unit, with 7 units of room around it), how far it
       reaches left of its place, and a line of points down through it, in hundredths of its height. The clear glass
       between two letters is cut along those lines, so its edges are hidden behind them.
       The last character tells apart two cuts of the same letter. y0 to y9 are the painted numbers of the year. */
    const SHEETS = {
        big: {
            width: 1900, height: 1320, at: {
                'Aa': [0, 0, 252, 256, 0, [43.9, 0, 43.9, 100]], 'Ab': [254, 0, 252, 256, 0, [43.9, 0, 43.9, 100]],
                'Ba': [508, 0, 202, 256, 0, [0, 0, 0, 100]], 'Ca': [712, 0, 226, 256, 0, [37.7, 0, 37.7, 10.6, 16.7, 34.5, 16.7, 73.5, 36, 92.9, 36, 100]],
                'Da': [940, 0, 238, 256, 0, [0, 0, 0, 100]], 'Ea': [1180, 0, 186, 256, 0, [0, 0, 0, 100]], 'Eb': [1368, 0, 186, 256, 0, [0, 0, 0, 100]],
                'Fa': [1556, 0, 178, 256, 0, [0, 0, 0, 100]],
                'Ga': [0, 258, 244, 256, 0, [37.7, 0, 37.7, 11.5, 16.7, 34.5, 16.7, 73.5, 36, 92.9, 36, 100]],
                'Ha': [246, 258, 238, 256, 0, [0, 0, 0, 100]], 'Ia': [486, 258, 82, 256, 0, [0, 0, 0, 100]],
                'Ja': [570, 258, 178, 256, -2, [52.6, 0, 52.6, 81.4, 42.1, 92.9, 42.1, 100]], 'La': [750, 258, 180, 256, 0, [0, 0, 0, 100]],
                'Ma': [932, 258, 294, 256, 0, [21.9, 0, 21.9, 100]], 'Na': [1228, 258, 238, 256, 0, [0, 0, 0, 100]],
                'Oa': [1468, 258, 256, 256, 0, [45.6, 0, 45.6, 100]], 'Pa': [0, 516, 196, 256, 0, [0, 0, 0, 100]],
                'Ra': [198, 516, 220, 256, 0, [0, 0, 0, 100]], 'Rb': [420, 516, 220, 256, 0, [0, 0, 0, 100]],
                'Sa': [642, 516, 198, 256, 0, [21.9, 0, 21.9, 35.4, 53.5, 67.3, 53.5, 100]], 'Ta': [842, 516, 226, 256, 0, [43, 0, 43, 100]],
                'Ua': [1070, 516, 234, 256, 0, [21.9, 0, 21.9, 84.1, 30.7, 92.9, 30.7, 100]],
                'Ub': [1306, 516, 234, 256, 0, [21.9, 0, 21.9, 84.1, 30.7, 92.9, 30.7, 100]],
                'Va': [1542, 516, 244, 256, 0, [69.3, 0, 69.3, 42.5, 55.3, 82.3, 54.4, 100]],
                'Ya': [0, 774, 234, 256, 0, [64.9, 0, 64.9, 24.8, 47.4, 55.8, 47.4, 100]], '0a': [236, 774, 220, 256, 0, [40.4, 0, 40.4, 100]],
                '1a': [458, 774, 126, 256, 0, [29.8, 0, 29.8, 100]], '1b': [586, 774, 126, 256, 0, [29.8, 0, 29.8, 100]],
                '2a': [714, 774, 198, 256, 0, [43.9, 0, 43.9, 13.3, 51.8, 21.2, 51.8, 57.5, 33.3, 76.1, 33.3, 100]],
                '2b': [914, 774, 198, 256, 0, [43.9, 0, 43.9, 13.3, 51.8, 21.2, 51.8, 57.5, 33.3, 76.1, 33.3, 100]],
                '3a': [1114, 774, 204, 256, -5.2, [48.2, 0, 48.2, 13.3, 57.9, 23.9, 58.8, 85.8, 51.8, 92.9, 51.8, 100]],
                '4a': [1320, 774, 226, 256, 0, [60.5, 0, 60.5, 100]],
                '5a': [1548, 774, 204, 256, -5.2, [26.3, 0, 26.3, 32.7, 37.7, 44.2, 42.1, 44.2, 57.9, 60.2, 57.9, 86.7, 51.8, 92.9, 51.8, 100]],
                '6a': [0, 1032, 202, 256, 0, [50.9, 0, 50.9, 5.3, 29.8, 26.5, 29.8, 100]],
                '7a': [204, 1032, 194, 256, 0, [51.8, 0, 51.8, 39.8, 37.7, 77, 36.8, 100]], '8a': [400, 1032, 202, 256, 0, [36, 0, 36, 100]],
                '9a': [604, 1032, 202, 256, 0, [46.5, 0, 46.5, 75.2, 28.9, 92.9, 28.9, 100]], ',a': [808, 1032, 80, 286, 0]
            }
        },
        small: {
            width: 1100, height: 384, at: {
                'Aa': [0, 0, 124, 124, 0, [50, 0, 50, 100]], 'Da': [126, 0, 118, 124, 0, [0, 0, 0, 100]], 'Db': [246, 0, 118, 124, 0, [0, 0, 0, 100]],
                'Ea': [366, 0, 96, 124, 0, [0, 0, 0, 100]], 'Eb': [464, 0, 96, 124, 0, [0, 0, 0, 100]], 'Fa': [562, 0, 92, 124, 0, [0, 0, 0, 100]],
                'Ha': [656, 0, 116, 124, 0, [0, 0, 0, 100]], 'Ia': [774, 0, 52, 124, 0, [0, 0, 0, 100]], 'Ma': [828, 0, 140, 124, 0, [33.3, 0, 33.3, 100]],
                'Na': [970, 0, 118, 124, 0, [0, 0, 0, 100]], 'Oa': [0, 126, 124, 124, 0, [50, 0, 50, 100]], 'Ra': [126, 126, 110, 124, 0, [0, 0, 0, 100]],
                'Sa': [238, 126, 100, 124, 0, [25, 0, 18.8, 31.9, 54.2, 68.1, 52.1, 100]], 'Ta': [340, 126, 112, 124, 0, [43.8, 0, 43.8, 100]],
                'Ua': [454, 126, 114, 124, 0, [16.7, 0, 16.7, 66, 31.2, 83, 31.2, 100]], 'Wa': [570, 126, 158, 124, 0, [66.7, 0, 66.7, 100]],
                'Ya': [730, 126, 116, 124, 0, [68.8, 0, 68.8, 10.6, 45.8, 34, 45.8, 100]], ',a': [848, 126, 50, 138, 0], 'y0': [900, 126, 102, 116, 0],
                'y1': [1004, 126, 62, 116, 0], 'y2': [0, 266, 92, 116, 0], 'y3': [94, 266, 96, 116, -5.2], 'y4': [192, 266, 104, 116, 0],
                'y5': [298, 266, 96, 116, -5.2], 'y6': [396, 266, 94, 116, 0], 'y7': [492, 266, 90, 116, 0], 'y8': [584, 266, 94, 116, 0],
                'y9': [680, 266, 94, 116, 0]
            }
        }
    };
    // How wide each letter is, in hundredths of its height
    const WIDTH = { A: 98, B: 76, C: 86, D: 92, E: 69, F: 65, G: 94, H: 90, I: 22, J: 62, L: 66, M: 116, N: 92, O: 100, P: 73, R: 84, S: 74, T: 86, U: 88, V: 94, W: 134, Y: 90, 0: 84, 1: 42, 2: 74, 3: 72, 4: 86, 5: 72, 6: 76, 7: 72, 8: 76, 9: 76, ',': 22 };
    // The right side of the panel follows the cloud, the sun or the moon in the picture behind it
    const EDGE = {
        noon: [[766, 96], [758, 108], [753, 120], [752, 129], [752, 138], [754, 147], [758, 156], [758, 159], [753, 165], [748, 174], [746, 183], [744, 192], [744, 201], [747, 213], [749, 219], [754, 228]],
        sunrise: [[784, 96], [784, 168], [771, 183], [763, 195], [753, 213], [748, 228]],
        sunset: [[778, 96], [768, 108], [759, 120], [750, 138], [744, 156], [739, 177], [738, 195], [739, 213], [742, 228]],
        moonlight: [[784, 96], [784, 135], [778, 153], [777, 162], [776, 174], [776, 183], [778, 195], [780, 207], [784, 216], [784, 228]]
    };
    // The same in the tall picture for phones, where the panel is as wide as the page down to the row with the day
    const EDGE_TALL = {
        noon: [[212, 112], [212, 163], [201, 171], [194, 180], [191, 189], [190, 198], [192, 207], [196, 216]],
        sunrise: [[212, 112], [212, 166], [204, 176], [197, 187], [192, 198], [188, 209], [186, 216]],
        sunset: [[209, 112], [202, 125], [197, 134], [194, 143], [191, 155], [190, 170], [191, 189], [194, 200], [197, 209], [200, 216]],
        moonlight: [[212, 112], [210, 125], [205, 134], [202, 143], [199, 155], [198, 170], [200, 189], [203, 200], [207, 209], [210, 216]]
    };
    // The year there: its middle, across and down, and how wide it may be between the edge of the disc and the leaves
    const YEAR_TALL = { noon: [279, 200, 122], sunrise: [281, 193, 122], sunset: [274, 177, 118], moonlight: [283, 176, 112] };
    const GLASS = ['ground', 'tag', 'strip', 'accent', 'bar', 'post', 'letters-big', 'letters-small'];

    const phone = matchMedia('(max-width: 37.49rem)');      // as in css/art/glass.css and js/themes.js

    let art, root, output, hero, notes, text, canvas, pictures, loading, shown, measured, frame;


    /* ---------- Setting the words ---------- */

    // Lays out a word. A long one is made narrower down to 88%, and after that lower as well
    function set(text, cap, room, gap = 8) {
        const letters = [], used = {};
        let width = 0;
        [...text].forEach((letter, i) => {
            if (letter === ' ') { width += 34; return; }
            used[letter] = (used[letter] ?? -1) + 1;
            letters.push({ letter, cut: 'ab'[used[letter] % 2], x: width });
            const next = text[i + 1];
            width += WIDTH[letter];
            if (next === ',') width += 'YTVPF7'.includes(letter) ? -10 : 5;
            else if (next && next !== ' ') width += gap - (/AT|TA|AY|YA|LT|LY|VE|TJ/.test(letter + next) ? 9 : 0);
        });
        const natural = cap / 100, squeeze = Math.min(1, room / (width * natural));
        const low = natural * Math.min(1, squeeze / .88);
        const y = cap - low * 100 < 12 ? natural : low;     // the strip this leaves above it has to be wide enough for glass
        const x = Math.min(y, room / width);
        return { letters, x, y, cap: y * 100, width: width * x };
    }


    /* ---------- Drawing the panel ---------- */

    // Puts one piece of glass in the panel: a shape, filled from its own part of a sheet
    function piece(c, shape, sheet, n) {
        const img = pictures[sheet];
        const xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
        const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
        const scale = Math.min(2, img.width / w, img.height / h);
        const at = (seed, room) => (n * seed % 97) / 97 * Math.max(0, room);
        c.save();
        c.beginPath();
        shape.forEach(p => c.lineTo(...p));
        c.clip();
        c.drawImage(img, at(37, img.width - w * scale), at(53, img.height - h * scale), w * scale, h * scale, x, y, w, h);
        // No two pieces let through quite the same light
        const shade = (n * 29 % 11) / 11 - .5;
        c.fillStyle = shade > 0 ? `rgb(255 250 235 / ${shade * .12})` : `rgb(8 6 14 / ${-shade * .16})`;
        c.fillRect(x, y, w, h);
        c.restore();
    }
    const level = (c, y, to, half = 2.3) => {
        const size = half / 2.3;
        for (let x = -8 - y * 37 % 120; x < to; x += 478) {     // each starts elsewhere, so their joins don't line up
            const w = Math.min(480, to - x);
            c.drawImage(pictures.bar, 0, 0, w * 2, 24, x, y - 6 * size, w, 12 * size);
        }
    };
    const upright = (c, x, from, to, lean = 0) => {
        c.save();
        c.transform(1, 0, lean / (to - from), 1, x, from);
        c.drawImage(pictures.post, 0, 0, 24, (to - from) * 2, -6 * .88, 0, 12 * .88, to - from);
        c.restore();
    };
    // Lead that follows a line, round where the line bends a little and with a corner where it turns. The panel's own edge
    // lies in the picture behind it, and this covers the seam between the two
    const came = (c, points) => {
        const way = ([x, y], [a, b]) => Math.atan2(b - y, a - x);
        c.save();
        c.lineCap = c.lineJoin = 'round';
        [[9, 'rgb(10 8 14 / .1)'], [6.4, 'rgb(10 8 14 / .24)'], [4.7, '#1b1a1d'], [3, 'rgb(62 60 64 / .3)', -.2], [1.3, 'rgb(120 116 116 / .22)', -.5]].forEach(([size, color, shift = 0]) => {
            c.beginPath();
            points.forEach(([x, y], i) => {
                const next = points[i + 1], turn = i && next && Math.abs(way(points[i - 1], [x, y]) - way([x, y], next));
                if (turn && turn < .5) c.quadraticCurveTo(x + shift, y + shift, (x + next[0]) / 2 + shift, (y + next[1]) / 2 + shift);
                else c.lineTo(x + shift, y + shift);
            });
            c.lineWidth = size;
            c.strokeStyle = color;
            c.stroke();
        });
        c.restore();
    };
    const line = (word, item, left, top) => SHEETS[word.sheet].at[item.key][5].reduce((all, v, i, points) =>
        i % 2 ? all : [...all, [left + (item.x + v) * word.x, top + points[i + 1] * word.y]], []);

    // The clear glass of a course, cut along the letters standing in it. `ends` are where it is cut besides
    function ground(c, word, left, top, bottom, ends, seed) {
        const cuts = [[[-8, top], [-8, bottom]]];
        if (word) word.letters.forEach(item => {
            if (item.letter === ',') return;
            const points = line(word, item, left, word.top);
            cuts.push(points);
        });
        ends.forEach(x => cuts.push([[x, top], [x, bottom]]));
        for (let i = 1; i < cuts.length; i++) piece(c, [...cuts[i - 1], ...[...cuts[i]].reverse()], 'ground', seed + i);
    }

    function stand(c, word, item, left) {
        const [x, y, w, h, before] = SHEETS[word.sheet].at[item.key];
        const nominal = word.sheet === 'big' ? 114 : 48, fx = word.x * 100 / nominal, fy = word.y * 100 / nominal;
        const up = item.letter === ',' && word.sheet === 'small' ? 7 : 0;       // the small comma stands on the lead: hanging over it, it was a dark knot
        c.drawImage(pictures[`letters-${word.sheet}`], x, y, w, h, left + (item.x + before) * word.x - 7 * fx, word.top - (7 + up) * fy, w / 2 * fx, h / 2 * fy);
    }
    const named = (word, sheet, top) => {
        word.sheet = sheet;
        word.top = top;
        word.letters.forEach(item => { item.key = SHEETS[sheet].at[item.letter + item.cut] ? item.letter + item.cut : `${item.letter}a`; });
        return word;
    };

    /* Both plans give, in units of the picture: the size of the canvas, the outline of the panel, the rows of words with
       the clear glass around them (`top` to `bottom`, ending at `to`, cut at `cuts` besides the letters), the narrow
       strips with their gold squares, other single pieces, other level leads, its edge beside the sun, and where the year
       goes. `over` is the level lead between the panel and the picture, and which way it lies over the picture.
       `seams` are the edges that get a lead of their own */
    const words = () => shown ? shown.toUpperCase().split(' ') : [];
    const nearest = edge => Math.min(...edge.map(p => p[0]));

    // Beside the picture's sun: heading and weekday in short rows, then month and day in one long one
    function wide() {
        const HEAD = 30, DAY = 80, MONTH = 96, BASE = 212, END = 228, left = 28;
        const [weekday, month, day, year] = words(), edge = EDGE[art.color()];
        const first = shown && named(set(weekday, DAY - HEAD - 2, 432 - left), 'small', HEAD + 1);
        const second = shown && set(`${month} ${day}`, BASE - MONTH - 1, nearest(edge) - 14 - left);
        if (second) named(second, 'big', BASE - second.cap);
        // A long month stands lower, under one more strip
        const above = second && second.top > MONTH + 2 ? second.top : 0;
        const firstEnd = first ? left + first.width : 0, secondEnd = second ? left + second.width : 0;
        return {
            width: 970, height: 232, left, over: [MONTH, -12],
            seams: [[[473.9, -8], [479.9, 46], [485.8, MONTH - 2]], art.color() === 'noon' ? [[773, 89], ...edge] : edge],     // at noon a bit further up the cloud
            outline: [[-8, -8], [471.7, -8], [477.7, 46], [483.7, MONTH], [edge[0][0] - 2.2, MONTH], ...edge.map(([x, y]) => [x - 2.2, y]), [edge.at(-1)[0] - 2.2, END - 2.2], [-8, END - 2.2]],
            pieces: [
                [[[-8, -8], [320, -8], [317, 14], [320, HEAD], [-8, HEAD]], 'tag', 3],
                [[[320, -8], [500, -8], [500, HEAD], [320, HEAD], [317, 14]], 'ground', 5],
                ...(above ? [180, 390, 620, 800].map((x, i, all) => [[[all[i - 1] ?? -8, MONTH], [x, MONTH], [x, above], [all[i - 1] ?? -8, above]], 'ground', 71 + i]) : [])
            ],
            rows: [
                { word: first, top: HEAD, bottom: DAY, to: 500, cuts: first && firstEnd < 440 ? [firstEnd + 15] : [], seed: 7, thin: true },
                { word: second, top: above || MONTH, bottom: BASE, to: 800, cuts: second ? [] : [300, 560], seed: 23 }
            ],
            strips: [
                { top: DAY, bottom: MONTH, to: 500, at: [14, 250, 470].filter(x => !first || Math.abs(x - firstEnd + 8) > 26), seed: 41 },
                { top: BASE, bottom: END, to: 800, at: [14, 300, 600].filter(x => !second || Math.abs(x - secondEnd + 12) > 34), seed: 47 }
            ],
            uprights: [[320, -8, HEAD], [14, HEAD, DAY], ...(above ? [180, 390, 620].map(x => [x, MONTH, above]) : [])],
            levels: above ? [[MONTH, 800]] : [],
            year: { text: year, middle: 882, at: 184, cap: 45, room: 148 }
        };
    }

    // On phones: weekday, month and day under each other, with the sun beside the day. The heading is above the panel
    function tall() {
        const DAY = 44, MONTH = 56, NEXT = 112, BASE = 203, END = 216, left = 16;
        const [weekday, month, day, year] = words(), color = art.color(), edge = EDGE_TALL[color], [middle, at, room] = YEAR_TALL[color];
        const first = shown && named(set(weekday, DAY - 3, 390 - 2 * left), 'small', 1.5);
        const second = shown && set(month, NEXT - MONTH - 2, 390 - 2 * left, 9);
        if (second) named(second, 'big', NEXT - second.cap - 1);
        const third = shown && set(day, BASE - NEXT - 3, nearest(edge) - 10 - left);
        if (third) named(third, 'big', BASE - third.cap - 1);
        const ends = [first, second, third].map(word => word ? left + word.width : 0);
        const cut = (end, last) => end && end + 14 < last - 20 ? [end + 14] : [];
        return {
            width: 390, height: 218, left, over: [NEXT - 2.2, 8], seams: [edge],
            outline: [[-8, -8], [400, -8], [400, NEXT - 2.2], [edge[0][0] - 2.2, NEXT - 2.2], ...edge.map(([x, y]) => [x - 2.2, y]), [edge.at(-1)[0] - 2.2, END - 2.2], [-8, END - 2.2]],
            // Without a date there is one large sheet, as a plain ground for the words that ask for one
            pieces: shown ? [] : [[[[-8, -8], [400, -8], [400, NEXT], [-8, NEXT]], 'ground', 5]],
            rows: [
                ...(shown ? [{ word: first, top: 0, bottom: DAY, to: 400, cuts: cut(ends[0], 390), seed: 7, thin: true }, { word: second, top: MONTH, bottom: NEXT, to: 400, cuts: cut(ends[1], 390), seed: 23 }] : []),
                { word: third, top: NEXT, bottom: BASE, to: 230, cuts: cut(ends[2], nearest(edge)), seed: 31 }
            ],
            strips: [
                ...(shown ? [{ top: DAY, bottom: MONTH, to: 400, at: [12, 195, 378].filter(x => Math.abs(x - ends[0] + 5) > 20), seed: 41 }] : []),
                { top: BASE, bottom: END, to: 230, at: [12, 104].filter(x => Math.abs(x - ends[2] + 9) > 24), seed: 47 }
            ],
            uprights: [], levels: [],
            year: { text: year, middle, at, cap: 34, room }
        };
    }

    function draw(reveal) {
        cancelAnimationFrame(frame);
        const box = canvas.getBoundingClientRect();
        if (!pictures || !box.width) return;
        const plan = phone.matches ? tall() : wide(), { left, rows, strips } = plan;
        const scale = box.width / plan.width * devicePixelRatio;
        canvas.width = Math.round(plan.width * scale);
        canvas.height = Math.round(plan.height * scale);
        const c = canvas.getContext('2d');
        c.imageSmoothingQuality = 'high';
        c.setTransform(scale, 0, 0, scale, 0, 0);

        const inside = over => {      // up to the inner edge of the lead around it, which is part of the picture behind
            c.beginPath();
            const [side, more] = plan.over;
            plan.outline.forEach(([x, y]) => c.lineTo(x, over && y === side ? y + more : y));
            c.closePath();
        };
        const squares = strips.flatMap(({ top, bottom, at }) => at.map(x => [x, top, bottom]));
        const base = () => {
            c.save();
            inside();
            c.clip();
            plan.pieces.forEach(one => piece(c, ...one));
            rows.forEach(({ word, top, bottom, to, cuts, seed }) => ground(c, word, left, top, bottom, [...cuts, to], seed));
            strips.forEach(({ top, bottom, to, at, seed }) => [...at, to].forEach((x, i, all) => {
                const from = all[i - 1] ?? -8;
                piece(c, [[from, top], [x, top], [x, bottom], [from, bottom]], 'strip', seed + i);
            }));
            squares.forEach(([x, top, bottom], i) => piece(c, [[x - 8, top], [x + 8, top], [x + 8, bottom], [x - 8, bottom]], 'accent', 61 + i));
            // Glass is darker where it meets its lead
            c.lineJoin = 'round';
            [[7, .07], [4, .1], [2, .2]].forEach(([size, dark]) => { inside(); c.lineWidth = size; c.strokeStyle = `rgb(10 8 14 / ${dark})`; c.stroke(); });
            c.restore();
        };
        const leads = () => {
            c.save();
            inside(true);
            c.clip();
            plan.uprights.forEach(one => upright(c, ...one));
            rows.forEach(({ top, bottom, cuts }) => cuts.forEach(x => upright(c, x, top, bottom)));
            squares.forEach(([x, top, bottom]) => { upright(c, x - 8, top, bottom); upright(c, x + 8, top, bottom); });
            plan.levels.forEach(([y, to]) => level(c, y, to));
            rows.forEach(({ top, bottom, to, thin }) => { if (top) level(c, top, to, thin ? 1.9 : 2.3); level(c, bottom, to, thin ? 1.9 : 2.3); });
            c.restore();
            plan.seams.forEach(points => came(c, points));
        };
        // The commas hang below their row, over its lead
        const commas = () => rows.forEach(({ word }) => { if (word && word.letters.at(-1).letter === ',') stand(c, word, word.letters.at(-1), left); });
        const paint = () => {
            const { text, middle, at, cap, room } = plan.year, sheet = SHEETS.small.at;
            if (!text) return;
            const digits = [...text], size = cap / 48;
            const width = digits.reduce((sum, d) => sum + WIDTH[d] + 7, -7) * cap / 100, fit = Math.min(1, room / width);
            let x = middle - width * fit / 2;
            digits.forEach(d => {
                const [sx, sy, w, h, before] = sheet[`y${d}`];
                c.drawImage(pictures['letters-small'], sx, sy, w, h, x + before * cap / 100 * fit - 5 * size * fit, at - cap / 2 - 5 * size, w / 2 * size * fit, h / 2 * size);
                x += (WIDTH[d] + 7) * cap / 100 * fit;
            });
        };

        const standing = rows.flatMap(({ word }) => word ? word.letters.filter(item => item.letter !== ',').map(item => [word, item]) : []);
        base();
        standing.forEach(([word, item]) => stand(c, word, item, left));
        leads();
        commas();
        paint();
        if (!reveal) return;
        // A new date is there at once. A light passes behind it from left to right and is gone in a quarter of a second
        const still = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
        still.getContext('2d').drawImage(canvas, 0, 0);
        const start = performance.now();
        const flash = now => {
            const time = Math.max(0, now - start);
            c.save();
            c.setTransform(1, 0, 0, 1, 0, 0);
            c.drawImage(still, 0, 0);
            c.restore();
            if (time >= 240) return;
            c.globalCompositeOperation = 'lighter';
            standing.forEach(([word, item], i) => {
                c.globalAlpha = Math.max(0, Math.min(1, 1 - (time - i / standing.length * 110) / 130)) * .6;
                if (c.globalAlpha) stand(c, word, item, left);
            });
            c.globalAlpha = 1;
            c.globalCompositeOperation = 'source-over';
            frame = requestAnimationFrame(flash);
        };
        flash(start);
    }


    /* ---------- Pictures ---------- */

    // The panel needs all its pictures at once. Until they are here the plain words show
    function load() {
        const color = art.color();
        if (loading === color) return;
        loading = color;
        art.pictures(GLASS, ok => {
            if (color !== art.color()) return;      // the color changed again meanwhile
            if (!ok) return clear();
            const images = GLASS.map(name => Object.assign(new Image(), { src: `images/art/glass/${color}/${name}.webp?v=${VERSION}` }));
            const here = () => art && color === art.color();
            // Drawn once each, one at a time and with a breath in between: the first drawing unpacks a picture,
            // and the page would stand still while all of them are
            const unpack = async () => {
                const pad = document.createElement('canvas').getContext('2d');
                for (const img of images) {
                    pad.drawImage(img, 0, 0, 8, 8, 0, 0, 8, 8);
                    (await createImageBitmap(pad.canvas, 0, 0, 1, 1)).close();
                    await new Promise(done => setTimeout(done));
                    if (!here()) return;
                }
                pictures = Object.fromEntries(GLASS.map((name, i) => [name, images[i]]));
                show(false);
            };
            Promise.all(images.map(img => img.decode())).then(unpack).catch(() => { if (here()) clear(); });
        });
    }
    function show(reveal) {
        if (!pictures) return;
        try {
            draw(reveal);
            art.set(hero, 'data-cut', shown ? '' : null);
        } catch (error) {
            clear();
            throw error;
        }
    }
    // Without the glass, the real words show
    function clear() {
        pictures = null;
        canvas.width = 0;
        art.set(hero, 'data-cut', null);
    }


    /* ---------- Layout ---------- */

    // Only what changed: a new value here makes the browser go through the whole page again, at every key
    const put = (el, name, value) => { if ((name.startsWith('--') ? el.style.getPropertyValue(name) || null : el.getAttribute(name)) !== value) art.set(el, name, value); };

    // The first day of each month has the month's name over its number. A marked day has its date on the strip instead,
    // so the name goes to the day after it
    function months(answer) {
        const cells = [...document.getElementById('route-days').children], due = cells.findIndex(cell => cell.matches('.due'));
        let name = null;
        cells.forEach((cell, i) => {
            const day = Calc.addDays(answer.rdd, i - due);
            if (!i || day.getDate() === 1) name = day.toLocaleDateString('en-US', { month: 'short' });
            if (!name || cell.matches('.pack, .load, .due')) return;
            art.set(cell, 'data-month', name);
            name = null;
        });
        // The key names the kinds of days. The names of the holidays are left out where they don't fit, and stay in the page for screen readers
        for (const item of document.getElementById('route-key').children) if (item.textContent.includes(' (')) art.set(item, 'data-short', item.textContent.split(' (')[0]);
    }

    /* The strip under the days has the pack and pickup dates below their days, and the notes when they fit. Otherwise the
       notes get a pane of their own, and so does the pack date. On phones the strip has three dates side by side, or two */
    function tuck() {
        const strip = document.querySelector('.route-ends'), load = document.getElementById('route-load'), rdd = document.getElementById('route-rdd');
        const cell = document.querySelector('#route-days .load'), packed = document.querySelector('#route-days .pack'), pack = document.querySelector('#route-top span:not(.month)');
        const key = document.getElementById('route-key'), desk = innerWidth >= 960;
        put(notes, 'data-beside', null);
        put(output, 'data-crowded', null);
        put(output, 'data-brief', null);
        put(output, 'data-key', desk ? 'beside' : null);
        put(output, '--key-high', null);
        const wide = strip.clientWidth;
        if (!cell || !wide) return;
        const left = strip.getBoundingClientRect().left, pad = desk ? 12 : parseFloat(getComputedStyle(strip).paddingLeft);
        const under = (day, label) => { const box = day.getBoundingClientRect(); return box.left + box.width / 2 - left - label.offsetWidth / 2; };
        const between = (low, x, high) => Math.max(low, Math.min(x, high));
        const end = wide - rdd.offsetWidth - pad, gap = desk ? 20 : 12, size = load.offsetWidth, own = pack?.offsetWidth || 0;
        const list = [...notes.children], width = list.reduce((sum, note) => sum + [...note.children].reduce((all, el) => all + el.getBoundingClientRect().width + 7, 20), -20);
        // The key fits on the days when nothing else reaches that far. It may cover the gap above them, but not the facts
        const facts = document.getElementById('stats').getBoundingClientRect().right - left, words = desk ? key.offsetWidth : 0;

        let at = desk ? between(pad, under(cell, load), end - size - 24) : pad, from = at + size, packAt = null, crowded = false;
        if (packed && own) {
            packAt = desk ? between(pad, under(packed, pack), at - gap - own) : pad;
            at = desk ? Math.max(at, packAt + own + gap) : (packAt + own + end - size) / 2;
            from = at + size;
            crowded = desk ? from + 24 > end : at < packAt + own + gap;
        } else if (own) {
            crowded = !desk || from + 48 + own > end;
            packAt = from + 24;
            if (!crowded) from = packAt + own;
        }
        if (crowded) {
            put(output, 'data-crowded', '');
            packAt = null;
            if (packed) { at = desk ? between(pad, under(cell, load), end - size - 24) : pad; from = at + size; }
        }
        put(load, '--pickup-at', `${at}px`);
        put(document.getElementById('route-top'), '--pack-at', packAt === null ? null : `${packAt}px`);
        if (!desk) return;
        if (list.length && width + 40 <= end - from) {
            put(notes, 'data-beside', '');
            put(notes, '--note-at', `${from + (end - from - width) / 2}px`);
        }
        const beside = wide - Math.max(facts, crowded ? own + 40 : 0) - 16;
        const below = () => {
            put(output, 'data-key', 'below');
            put(output, '--key-high', `${key.offsetHeight + parseFloat(getComputedStyle(key).marginTop)}px`);
            return root.scrollHeight <= innerHeight;
        };
        if (words <= beside) return;
        const room = root.scrollHeight <= innerHeight;
        // With the names of the holidays it goes below the days, if the page has room for that or scrolls anyway. Else without them
        if (key.querySelector('[data-short]')) {
            if (below() ? key.offsetHeight < 2 * parseFloat(getComputedStyle(key).lineHeight) : !room) return;
            put(output, 'data-key', 'beside');
            put(output, '--key-high', null);
            put(output, 'data-brief', '');
            if (key.offsetWidth <= beside) return;
        }
        if (!below() && room) { put(output, 'data-key', null); put(output, '--key-high', null); }
    }

    // The message gets the room its words need, but a long wording of the visitor's own must not push the page apart
    function measure() {
        art.set(output, '--words', null);
        art.set(text, 'data-long', null);
        const rem = parseFloat(getComputedStyle(root).fontSize), needed = text.scrollHeight;
        if (needed <= text.clientHeight) return;
        if (needed < 28 * rem) art.set(output, '--words', `${needed}px`);
        else art.set(text, 'data-long', '');        // it scrolls, and ends above the agent button
    }

    function settle() {
        const days = document.getElementById('route-days'), count = days.childElementCount;
        // As many rows as leave room for the name of a month, and at least two for a long shipment. Phones have their own
        const rows = phone.matches ? 1 : Math.max(count > 38 ? 2 : 1, Math.ceil(count * (innerWidth >= 960 ? 21 : 25) / (days.offsetWidth || innerWidth)));
        put(days, 'data-rows', rows > 1 ? String(rows) : null);
        put(days, '--rows', String(rows));
        put(days, '--half', String(Math.ceil(count / rows)));
        // On phones the days stand in rows, as many to a row as leaves about three places for the last one, the delivery date
        const most = count > 33 ? 13 : count > 27 ? 12 : 10, places = n => n - (count - 1) % n, left = n => places(n) < 2 ? 9 : Math.abs(places(n) - 3);
        put(days, '--across', String([most, most - 1, most - 2].sort((a, b) => left(a) - left(b))[0]));
        put(root, 'data-tall', 'false');
        tuck();
        measure();
        measured = text.textContent;
        // Taller than the window: the message keys stay in view on their own strip of glass
        put(root, 'data-tall', String(root.scrollHeight > innerHeight + 1));
        // Taller than the picture: more of the bank is added below it
        put(root, 'data-deep', String(output.offsetHeight > canvas.offsetWidth / 970 * 700 + 1));
    }

    Art.style('glass', {
        enter(kit) {
            art = kit;
            root = document.documentElement;
            output = document.querySelector('.output');
            hero = document.querySelector('.hero');
            notes = document.getElementById('notes');
            text = document.getElementById('message-text');
            canvas = art.add(hero, 'canvas', 'panel-glass', hero.firstChild);
            shown = '';
            loading = pictures = null;
            load();
            let size = 0;
            art.watch(canvas, () => {       // before the next paint, so the panel never shows stretched
                if (size === canvas.offsetWidth) return;
                size = canvas.offsetWidth;
                show(false);
            });
            art.watch(output, settle);
            const words = new MutationObserver(() => { if (text.textContent !== measured) settle(); });      // another message, or another wording
            words.observe(text, { childList: true });
            art.undo(() => words.disconnect());
            document.fonts.ready.then(() => { if (art === kit) settle(); });
        },
        date(answer, fresh) {
            const date = answer ? Calc.toLong(answer.rdd) : '';
            // The same date again stays as it is
            if (date !== shown) {
                shown = date;
                show(fresh && Boolean(answer) && art.moving());
            }
            // Once, after the page has finished writing the rest of the answer
            queueMicrotask(() => {
                if (!art) return;
                if (answer) months(answer);
                settle();
            });
        },
        look() {
            load();
            settle();
        },
        leave() {
            cancelAnimationFrame(frame);
            art = pictures = loading = null;
        }
    });
})();
