/* ART TABLE: the letters cut out of painted paper for the date, the rows of the day strip, the drawing beside the weekday
   and the scissors that look at the pointer. css/art/table.css does the rest. How a style's script works is in js/art.js. */
(() => {
    /* The letters that months, weekdays and numbers need, each cut twice by an unsteady hand: how wide it is, then two outlines.
       A capital is CAP units tall and stands on the line at 0 */
    const CAP = 722;
    const SHAPES = {
        ',': [188, 'M168-130l-26 240-96-8 18-106-43-1-5-118z', 'M166-116l-26 224-94-10 17-96-51-12 16-111z'],
        '0': [513, 'M496-376l1 113-41 96-35 75-58 62-75 26-97 3-76-35-49-65-45-104-2-271 46-153 71-52 68-27 75-10 70 25 55 27 39 44 40 79zM303-369l-20-144-19-26-26-6-32 43-13 158 11 114 29 54 36 5 16-35z', 'M499-378l-10 117-30 104-44 72-50 52-78 38-85-2-90-47-50-52-37-109-7-268 51-150 74-58 62-26 72-14 73 21 48 28 42 49 43 87zM302-377l-9-141-35-21-30 3-26 28-11 157 18 116 27 57 38-3 15-30z'],
        '1': [366, 'M136-9l22-454-37 15-42-4-85-23-2-21 118-218 225 0-3 697-59 17z', 'M138 1l19-471-24 20-51-3-85-29-11-19 129-212 217-4-1 702-66 27z'],
        '2': [498, 'M209-152l254 0 13 143-458 19 8-190 32-69 214-167 24-51-5-63-40-11-32 24-19 95-176 7-12-100 25-88 43-61 64-38 99-9 111-2 59 43 58 66 13 85-2 108-52 82-174 105z', 'M209-149l253 2 19 148-468 8 11-182 30-78 227-164 24-57-22-58-32-4-38 21-16 94-177 6-4-102 19-85 51-58 54-44 106-20 112 20 57 28 45 75 20 72 0 120-50 69-172 121z'],
        '3': [492, 'M22-100l-13-131 163-1 29 45 46 23 30-25 13-25-26-60-41-9-67 8-6-63 0-96 128-16 5-23 6-46-40-30-55 25-27 43-149-6 1-84 25-70 69-44 110-26 106 3 90 42 43 69 8 156-5 292-34 79-59 54-46 11-185-1-86-43z', 'M30-90l-17-132 158-3 29 34 44 23 43-18 3-35-31-48-44-16-59-3-15-52 8-95 125-23 13-20-2-46-45-15-45 24-20 30-161-5 8-87 25-57 65-61 121-25 88 13 102 52 39 59 14 155-15 285-40 99-41 35-56 15-173-2-93-41z'],
        '4': [469, 'M403-330l70-8-15 169-61-8-14 162-4 13-158 7 9-197-214 1-22-151 224-364 189-4zM252-529l-81 169-16 24 90 4z', 'M401-342l70 12-13 159-63-5-14 163-12 16-151 8 3-203-211 0-9-151 225-361 175 4zM251-524l-80 157-19 28 90 5z'],
        '5': [503, 'M198-215l34 45 39 3 23-30 1-71-26-72-43-7-210 4 2-363 458 8-1 151-268-3 1 16 2 14 91 13 64 18 81 78 24 60 23 102-10 119-21 40-56 59-87 31-112 17-94-20-45-42-29-47-11-43 7-83z', 'M196-223l38 63 31-13 22-21 18-72-31-68-54-9-200-8-2-345 456-12-2 156-267 9-10 15 14 16 89-4 75 22 74 86 19 61 22 99-9 111-10 48-60 57-94 37-105 8-95-18-52-39-31-43-10-47 7-83z'],
        '6': [503, 'M235 5l-105-18-35-32-47-67-32-158 5-279 34-72 74-45 95-37 96-13 77 23 54 60 24 81 0 70-163 6-17-70-23-11-13-1-36 63-7 160 121-31 89 27 57 65 16 100-21 73-62 59-71 41zM332-246l-68 33 14 56 37 3 29-27-1-38z', 'M235 7l-104-28-33-31-39-60-33-164 1-276 35-57 57-55 95-46 109 1 73 17 58 60 31 78-5 74-173 4-5-65-29-18-25 10-31 57 9 156 114-21 88 15 52 64 17 111-26 72-52 57-74 26zM324-248l-55 37 7 49 38 2 23-15 5-47z'],
        '7': [476, 'M12-570l-1-139 472 5-7 135-297 572-182-13 265-541z', 'M8-568l5-143 471 10 0 140-301 556-186-6 263-553z'],
        '8': [490, 'M402-344l54 65 24 81-24 89-51 69-68 43-104 12-92-12-73-43-39-60-22-72 9-90 52-96-43-69-6-87 25-91 43-71 75-34 107-9 87 20 62 32 46 81 17 106-26 72zM272-485l-33-42-35 33 16 34 21 20 23-7zM273-261l-28-11-31 5-12 39 7 36 70 9 10-42z', 'M398-340l50 63 26 80-18 79-51 89-72 33-106 11-92-10-75-52-28-57-18-74 12-90 50-85-47-78-7-76 22-92 50-67 71-40 110-9 77 10 75 47 39 77 18 102-24 60zM276-489l-38-34-32 32 9 26 22 25 31-7zM273-256l-34-20-20 14-18 35 6 41 65 1 16-39z'],
        '9': [513, 'M475-582l11 389-18 82-35 63-36 26-72 33-94-6-90-25-67-30-58-79 4-97 181-6 23 41 12 10-1-4 8 9 11-8 29-24 12-69-4-17-69 16-71-24-53-21-50-50-33-61 2-71 13-73 25-54 56-50 94-33 142 12 80 16 29 50zM230-534l-13 24 4 42 32 26 32-9 19-24-5-49-32-19z', 'M479-576l18 378-20 82-32 57-46 32-81 36-77-8-99-22-78-32-40-72-12-98 195-1 7 32 26 6 6 0 4-3 1 13 22-38 17-72 1-10-77 9-60-14-64-24-40-52-32-60 0-71 1-69 38-60 52-40 102-39 128 2 83 29 47 43zM227-533l-11 22 9 43 24 25 37-2 18-33 1-48-36-17z'],
        'A': [434, 'M459 0l-173-2-40-152-17-17-28 8-48 165-157 3 64-437 77-266 165-10zM243-295l-18-209-23 209z', 'M456-4l-169-1-41-154-19-9-17 7-45 170-173-9 70-426 67-276 175-13zM246-295l-23-208-16 209z'],
        'B': [477, 'M482-175l-28 107-70 60-142 16-210-15-2-684 108-21 116-11 87 35 71 46 37 64 10 69-14 81-46 80 64 104zM255-546l-63-4 2 128 59-5 35-34 8-38zM288-234l-26-29-63-14-5 131 95-22z', 'M477-181l-22 118-72 44-140 27-210-12-10-691 110-23 119 2 86 28 74 44 38 58 5 79-11 77-37 85 67 95zM254-543l-63-11 8 136 60-4 27-38 7-46zM286-236l-25-31-63-10 4 130 86-13z'],
        'C': [488, 'M199-523l-1 297 49 75 25-9 26-25 6-104 166 6 16 72-19 79-41 80-81 41-113 31-96-16-93-51-29-72 3-433 14-73 42-67 48-18 102-27 79 19 98 44 62 80 25 82-11 83-66 25-119-17-14-115-26-13-23 7z', 'M196-523l1 293 50 70 32-7 23-16 2-108 171 15 5 67-7 81-51 78-77 42-102 24-104-9-82-48-29-87-15-417 30-85 41-58 44-22 89-21 97 14 78 42 68 81 20 77-1 95-66 14-119-8-10-119-29-18-36 7z'],
        'D': [482, 'M467-472l16 64-16 183-46 96-95 126-279 4-27-231-1-456 131-19 138-7 33 16 88 74zM312-377l-37-89-74-11-10 253 62 2 29-22 25-69z', 'M469-477l5 75-11 181-44 104-94 119-289-4-15-234-3-455 142-21 125 7 33 9 92 72zM312-375l-36-92-79-18-5 261 57 7 33-25 29-66z'],
        'E': [481, 'M469-2l-442 7-2-706 452 5-6 143-265 17-5 83 8 33 128-6 5 49-7 96-126 9 10 132 254-4z', 'M470 3l-446 2 3-694 450-11 1 152-263 14-10 75 8 37 118-4 7 47 4 98-123 11-6 118 265 9z'],
        'F': [494, 'M376-261l-138 16-2 245-204 1-8-689 283-13 204 18-6 159-273 5 7 93 129-14 0 19z', 'M371-260l-128 14-11 248-211-9 3-681 281-19 194 16 4 161-272 20 11 72 125-1-5 20z'],
        'G': [481, 'M222-358l248 4 1 113-13 134-34 63-67 49-113 19-91-8-64-39-45-51-10-57-26-235 13-204 58-84 91-40 142-13 93 47 56 90 6 104-163-10-37-65-38-16-25 10-19 109-7 115 7 118 19 64 44 3 46-20 17-62-80-19z', 'M225-354l236 0 11 114-2 130-42 75-66 33-122 23-94-15-64-39-33-43-17-51-24-239 13-197 55-91 104-45 126 0 101 40 50 77 2 119-156-2-31-86-49-2-17 9-24 101-1 128 3 118 26 56 37 6 48-20 14-75-75-9z'],
        'H': [499, 'M483-4l-165 6-26-272-38-10-40 0-7 275-51 16-107-8-24-701 166 1 11 257 50 13 36-6-2-270 177-1z', 'M479-8l-168 11-18-282-40 8-35-7-13 270-44 9-111-6-19-694 147 4 26 254 48 1 39-2 6-258 158-14z'],
        'I': [260, 'M232-694l0 686-50 20-153 8 4-734z', 'M230-698l4 694-42 14-173 9 6-732z'],
        'J': [463, 'M446-722l-5 489-15 87-14 58-52 54-102 42-91 5-84-18-35-37-33-70-19-173 174-3 22 97 26 23 31-3 15-66-4-474z', 'M441-710l-3 479-2 88-28 57-50 62-90 26-114 4-67-13-39-39-31-59-30-183 184 2 23 103 16 9 31 2 29-61-12-477z'],
        'L': [461, 'M470-161l-6 156-11 4-430 12 8-721 86-5 98 15-4 538z', 'M472-162l-6 158-22 11-427 1 8-719 90-12 96 18 0 540z'],
        'M': [501, 'M468 4l-152-2-11-317-61 83-56-75 15 308-171 0-10-683 162-17 59 132 62-133 166 0z', 'M473 6l-171 2-3-317-56 65-55-66 21 310-178 7-7-696 165-12 62 134 49-128 172-6z'],
        'N': [498, 'M312 6l-110-284-7 285-173-10 18-697 65-2 90 11 110 258 3-268 162-1-4 708z', 'M313 2l-120-277 3 276-170 6 12-712 76-7 80 17 104 258 12-274 165 9-7 711z'],
        'O': [483, 'M471-466l-11 294-10 71-35 53-65 49-98 16-106 0-80-45-40-91-15-291 25-161 48-88 71-31 62-16 75 8 80 24 44 20 32 52zM305-177l3-321-19-44-39-21-54 22-28 69-12 145 8 153 51 33 57 5z', 'M471-462l-13 293-9 73-40 54-59 45-98 22-105-10-76-34-50-105-1-295 5-150 50-93 69-36 78-4 73 0 75 23 46 28 33 48zM309-173l-5-330-25-35-42-17-34 17-44 70-7 147 18 154 48 27 50 0z'],
        'P': [497, 'M502-457l-28 81-67 65-83 49-92 13-11 247-192 5-4-700 184-18 174 42 65 33 30 52 17 64zM200-559l9 147 92-12 20-42-10-60-38-23z', 'M499-459l-28 81-74 74-77 35-89 13-9 251-200 1 4-693 195-27 163 47 65 43 25 36 16 75zM194-562l10 155 98-18 24-41-16-62-36-24z'],
        'R': [518, 'M530 1l-199 6-104-224 1 202-72 23-116-8-17-701 160-18 134 1 94 36 65 78 35 90-11 92-56 90-89 30zM318-499l-33-52-92-8 7 120 91-5z', 'M530-4l-189 1-125-216 15 204-75 23-121-1-13-706 157-23 132 10 89 28 85 73 38 102-27 90-53 82-95 37zM311-495l-25-63-94 4 5 109 93 5z'],
        'S': [485, 'M385-458l-92-13-9-40-26-27-28 5-32 21 2 38 25 26 147 63 83 85 18 62 8 59-43 103-83 60-84 29-103-12-96-48-56-69-19-96 189-2 4 39 50 29 38-21 15-28-43-59-139-54-83-68-16-63-5-55 15-60 41-62 61-61 62-27 114 6 80 16 71 72 35 94-7 49z', 'M378-469l-77-9-3-30-46-34-26 12-26 24 7 36 13 17 140 57 91 101 23 55-2 63-42 108-73 58-82 16-110-9-90-46-62-69-10-94 171 7 17 43 50 17 33-17 9-46-27-48-149-52-74-80-22-47 3-59 4-62 33-57 68-59 71-29 114 8 82 18 68 57 29 93-12 64z'],
        'T': [443, 'M450-706l-9 178-118-5-6 532-184 16-6-556-128 3-3-164z', 'M442-702l-3 167-116 3-1 535-184 12-12-549-126-11-9-165z'],
        'U': [505, 'M496-474l-25 338-61 105-64 40-104 13-90-20-85-53-41-43-4-56 0-533 171 11 10 487 38 38 38-10 26-30 0-489 108-13 68 16z', 'M488-482l-15 353-60 98-70 46-90 8-106-20-85-48-36-55-3-53 4-531 164 15 21 486 30 44 28-15 23-41 16-482 106-10 74 9z'],
        'V': [440, 'M292 6l-171-9-88-408-28-271 16-6 70-12 84 9 32 406 76-410 174 11z', 'M288 3l-171-8-85-401-37-269 22-14 80-11 78 0 32 405 81-409 179 22z'],
        'W': [465, 'M463-693l-73 688-107 12-49-145-32 141-123-2-48-378-29-322 179-1 7 347 39-120 37 35 14 84 11-345z', 'M460-693l-58 692-119-4-43-145-49 142-106 10-52-378-30-320 172-13 20 366 29-135 39 42 11 83 14-342z'],
        'Y': [435, 'M163 12l-175-6 133-359-115-346 114-10 50 24 54 190 74-196 164-13-59 180z', 'M165 14l-175-11 134-348-123-354 119-2 46 8 67 188 65-188 156-4-47 172z']
    };
    const root = document.documentElement, $id = id => document.getElementById(id);

    /* ---------- The painted papers ---------- */

    // letters.webp holds two rows of five papers: the first for the month and the day, the second for the weekday and the year.
    // Letters next to each other never come from the same one
    const PATCH = 340, TAKE = [0, 3, 1, 4, 2];
    // A comma stands clear of the letter before it: touching, it made a G of a 6 and gave the 1 a foot.
    // Its width, the table showing before it, and the space between the month and the day, for capitals one unit tall
    const COMMA = .2, CLEAR = .07, SPACE = .34;
    let papers = null, dyed;    // the picture, once it is here, and the color it is of

    // A number that looks like chance but is the same for the same date, so nothing jumps when the window changes size
    function dice(text) {
        let seed = [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 2147483646, 7) + 1;
        return (from, to) => from + (to - from) * ((seed = seed * 16807 % 2147483647) / 2147483647);
    }

    // What to cut for one word: a list of letters with their places, for capitals one unit tall. `first` is the paper to start with:
    // the day begins with one that stands out well from its disc
    function cut(text, row, turnBy = 0, first = row) {
        const roll = dice(text), letters = [], times = {};
        let left = 0, sheet = first, turn = turnBy;
        [...text].forEach(letter => {
            const shape = SHAPES[letter];
            if (!shape) { left += .2; return; }
            const comma = letter === ',', wide = comma ? COMMA : shape[0] / CAP + .004;
            if (comma) left += CLEAR;
            times[letter] = (times[letter] ?? -1) + 1;
            turn = (turn + roll(48, 84)) % 180;
            letters.push({
                letter, comma, left, wide, shape: shape[1 + times[letter] % 2], half: shape[0] / 2,
                size: comma ? .95 : roll(.97, 1.045), tilt: comma ? roll(-5, 5) : roll(-3, 3), rise: comma ? 0 : roll(-.02, .02),
                x: TAKE[sheet++ % 5] * PATCH, y: row * PATCH, turn: turn - 70, light: Math.floor(roll(0, 3))
            });
            left += wide;
        });
        return { letters, wide: left };
    }

    /* Cuts one letter out: its shadow, the white edge of the paper on the side away from the light, the paint, and light over
       a slight bend. `tall` is the height of a capital in pixels, `across` how much wider than usual it is cut */
    function paint(item, tall, across) {
        const { el, comma, shape, half, size, tilt, turn, light } = item, dpr = Math.min(devicePixelRatio || 1, 3);
        const unit = tall / CAP * size, wide = item.wide * tall * across, lift = Math.max(.35, tall / 115), room = Math.ceil(9 * lift + tall * .06);
        const width = Math.ceil(wide * (comma ? 1.4 : 1.08) + room * 2), height = Math.ceil(tall * (comma ? .56 : 1.09) + room * 2);
        const line = comma ? room + tall * .36 : height - room - tall * .035;      // where the letter stands
        el.width = width * dpr;
        el.height = height * dpr;
        el.style.width = `${width}px`;
        el.style.height = `${height}px`;
        const pen = el.getContext('2d'), path = new Path2D();
        path.addPath(new Path2D(shape), new DOMMatrix([unit * across, 0, 0, unit, -half * unit * across, 0]));
        const lay = (x, y) => { pen.setTransform(dpr, 0, 0, dpr, (width / 2 + x) * dpr, (line + y) * dpr); pen.rotate(tilt * Math.PI / 180); };
        const shade = (alpha, blur, x, y) => { pen.shadowColor = `rgb(30 24 22 / ${alpha})`; pen.shadowBlur = blur * lift * dpr; pen.shadowOffsetX = x * lift * dpr; pen.shadowOffsetY = y * lift * dpr; };
        const edge = getComputedStyle(root).getPropertyValue('--cut-edge').trim() || '#fbf6ea';
        pen.fillStyle = edge;
        lay(1.2 * lift, 1.3 * lift);
        shade(.34, 6, 2.6, 3.4);
        pen.fill(path);
        shade(.5, 2, .5, .8);
        pen.fill(path);
        pen.shadowColor = 'transparent';
        lay(0, 0);
        pen.save();
        pen.clip(path);
        const patch = Math.max(tall * 1.36, 60);
        pen.translate(0, comma ? 0 : -tall / 2);
        pen.rotate(turn * Math.PI / 180);
        pen.drawImage(papers, item.x + 1, item.y + 1, PATCH - 2, PATCH - 2, -patch / 2, -patch / 2, patch, patch);
        pen.restore();
        const [x0, y0, x1, y1] = [[-.5, -1, .5, 0], [-.5, 0, .5, -1], [-.5, -1, -.2, 0]][light];
        const bend = pen.createLinearGradient(x0 * wide, y0 * tall, x1 * wide, y1 * tall);
        bend.addColorStop(0, 'rgb(255 255 255 / .13)');
        bend.addColorStop(.45, 'rgb(255 255 255 / 0)');
        bend.addColorStop(1, 'rgb(0 0 0 / .15)');
        pen.fillStyle = bend;
        pen.fill(path);
        return { x: -width / 2, y: -line };
    }


    /* ---------- The date ---------- */

    let art, hero, sheet, route, box, disc, drawing, strips, eyes, words, shown, drawn;

    // Returns true when the date on the page is a different one now
    function build(answer) {
        const text = answer ? Calc.toLong(answer.rdd) : '';
        if (text === shown) return false;
        const last = words;
        shown = text;
        drawn = '';
        words = null;
        if (!text) { box.replaceChildren(disc); return true; }
        const [weekday, month, day, year] = text.toUpperCase().split(' ');
        // A word that stays, such as the year, keeps its letters: cutting them out is most of the work
        const same = (name, text, ...how) => last?.[name].text === text ? last[name] : { text, ...cut(text, ...how) };
        words = { weekday: same('weekday', weekday, 1), month: same('month', month, 0), day: same('day', day, 0, 40, 2), year: same('year', year, 1, 90) };
        let count = 0;
        const all = [disc];
        Object.entries(words).forEach(([name, word]) => word.letters.forEach((item, i) => {
            item.el ??= document.createElement('canvas');
            // A letter that was already there stays lying where it is. Only the others are put down (.new)
            item.el.className = (last?.[name].letters[i]?.letter === item.letter ? '' : 'new ') + (item.comma ? 'comma' : '');
            item.el.style.setProperty('--i', count++);
            all.push(item.el);
        }));
        box.replaceChildren(...all);
        return true;
    }

    // The real date is hidden only while there are cut out letters to see in its place
    function dress() {
        art.set(hero, 'data-laid', words ? '' : null);
        art.set(hero, 'data-cut', papers && words ? '' : null);
    }
    function findPapers() {
        const color = dyed = art.color();
        papers = null;
        drawn = '';
        dress();
        art.pictures(['letters'], async ok => {
            if (!ok || color !== art.color()) return;       // the color changed again meanwhile
            const picture = Object.assign(new Image(), { src: `images/art/table/${color}/letters.webp?v=${VERSION}` });
            try { await picture.decode(); } catch { return; }
            if (color !== art.color() || !hero) return;
            papers = picture;
            dress();
            settle();
        });
    }

    /* Three rows: the weekday, the month and the day as wide as the sheet, and the year with the facts beside it.
       Letters are cut wider or narrower to fill the row, within reason, and what height is left over goes to the weekday */
    function fit() {
        if (!words) { place(drawing, 0); return; }
        const css = getComputedStyle(hero), rem = parseFloat(getComputedStyle(root).fontSize), width = hero.clientWidth;
        const top = parseFloat(css.getPropertyValue('--from')) * rem, foot = parseFloat(css.getPropertyValue('--year')) * rem;
        if (!(width && top)) return;        // without the stylesheet, such as in print
        const { weekday, month, day, year } = words, row = month.wide + day.wide + SPACE, page = innerWidth < 960, narrow = page && width < rem * 33;
        const low = tall => Math.min(tall * .74, width / weekday.wide / .76);
        // On a page that scrolls the date is as tall as its width asks for. Beside the message it has the height the sheet leaves it
        const free = Math.min(width / row / .7, rem * (narrow ? 7 : 9)), bottom = page ? Math.floor(top + low(free) + free * 1.31 + foot) : hero.clientHeight, room = bottom - top - foot;
        const tall = page ? free : Math.min(room * .65, width / row / .66, rem * 13), across = Math.min(1.2, width / row / tall);
        const spare = room - tall * 1.09, small = page ? low(tall) : Math.min(spare * .77, low(tall)), wideDay = Math.min(1.1, width / weekday.wide / small);
        // A tall sheet has room for the whole drawing between the date and the year
        const extra = Math.max(0, spare - small), band = !page && extra > rem * 5 ? Math.min(width / 4, extra * .74) : 0, gap = (extra - band) / 2.2;
        const first = top + small + gap * .15, second = first + gap + tall, dayLeft = Math.min((month.wide + SPACE) * tall * across, width - day.wide * tall * across);
        const key = [width, bottom, tall, small, foot, art.color(), devicePixelRatio, Boolean(papers)].map(n => typeof n === 'number' ? n.toFixed(1) : n).join();
        if (key === drawn) return;
        drawn = key;
        const [name, date] = hero.querySelectorAll('.rdd-weekday, .rdd-date');
        real('weekday', name.textContent, first, small, weekday.wide * small * wideDay);
        real('date', date.firstChild.data, second, tall, dayLeft + day.wide * tall * across);
        real('year', shown.slice(-4), bottom - foot * .02, foot * .88, year.wide * foot * .88);
        art.set(hero, '--tall', `${bottom.toFixed(1)}px`);
        art.set(route.parentElement, '--facts', `${(year.wide * foot * .88 + rem * 1.6).toFixed(1)}px`);
        // The day stands on a disc of paint, which ends on the sheet, and above the facts where these are beside the year
        const number = day.wide - COMMA - CLEAR, middle = dayLeft + number * tall * across / 2, round = Math.max(tall * 1.5, number * tall * across * 1.42);
        const discTop = second - tall / 2 - round / 2, edge = width + parseFloat(getComputedStyle(sheet).paddingRight) - rem * .5;
        const right = Math.min(middle + round / 2, edge), under = narrow ? discTop + round : Math.min(discTop + round, bottom - foot + rem * .2);
        Object.assign(disc.style, { width: `${right - middle + round / 2}px`, height: `${under - discTop}px`, left: `${middle - round / 2}px`, top: `${discTop}px` });
        // The drawing fills up the row of a short weekday, or on a phone the row of the year, with as many whole things as there is room for
        const things = (room, high) => [4, 2.92, 1.85, 1.16].find(n => n * high <= room) || 0;
        const beside = width - rem * 1.2 - (narrow ? year.wide * foot * .88 : weekday.wide * small * wideDay);
        if (band) place(drawing, 4, band, bottom - foot - band - gap * .4);
        else if (narrow) { const high = Math.min(foot * 1.15, Math.max(beside / 4, foot * .95)); place(drawing, things(beside, high), high, bottom - high + foot * .04); }
        else place(drawing, things(beside, small * 1.12), small * 1.12, first - small * 1.06);
        if (!papers) return;
        // `hang`: how far a comma comes down below the line. The day comes close under the weekday, so there it has only the gap
        const put = (word, left, base, tall, across, hang = .2) => word.letters.forEach(item => {
            const how = [tall, across, devicePixelRatio, dyed].join();
            if (item.how !== how) Object.assign(item, { from: paint(item, tall, across), how });
            const from = { ...item.from };
            if (item.comma) from.y += (hang - .145) * tall;
            Object.assign(item.el.style, { left: `${(left + (item.left + item.wide / 2) * tall * across + from.x).toFixed(1)}px`, top: `${(base + item.rise * tall + from.y).toFixed(1)}px` });
        });
        put(weekday, 0, first, small, wideDay, Math.min(.16, gap / small * .85 - .05));
        put(month, -.01 * tall, second, tall, across);
        // Its foot stays above the facts where these are beside the year
        put(day, dayLeft, second, tall, across, narrow ? .2 : Math.min(.2, (bottom - foot - rem * .1 - second) / tall));
        put(year, 0, bottom - foot * .02, foot * .88, 1);
    }
    // The real words lie under the cut out ones, as large and as wide, for whoever selects them
    const ruler = document.createElement('canvas').getContext('2d');
    function real(name, text, base, tall, wide) {
        ruler.font = `900 100px ${getComputedStyle(root).getPropertyValue('--font-fat')}`;
        const { width, fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ruler.measureText(text), size = Math.min(tall / .722, wide / width * 100);
        art.set(hero, `--${name}-size`, `${size.toFixed(1)}px`);
        art.set(hero, `--${name}-at`, `${(base - (tall - size * .722) / 2 - size * (100 + up - down) / 200).toFixed(1)}px`);
    }
    function place(el, wide, high = 0, top = 0) { Object.assign(el.style, wide ? { width: `${wide * high}px`, height: `${high}px`, top: `${top}px`, display: '' } : { display: 'none' }); }


    /* ---------- The day strip ---------- */

    // One row while every scrap is wide enough for its number to stand alone, then more. The spread lies on a torn strip
    function days(answer) {
        const cells = [...$id('route-days').children];
        if (!cells.length || !route.clientWidth) return;
        const rem = parseFloat(getComputedStyle(root).fontSize), width = route.clientWidth, page = innerWidth < 960, least = rem * (page && width < rem * 33 ? 1.4 : 1.9);
        const lay = rows => { art.set(route, 'data-rows', String(rows)); art.set(route, '--across', String(Math.ceil(cells.length / rows))); };
        let rows = Math.ceil(cells.length * least / width);
        if (!page && rows > 2) rows = Math.max(3, Math.ceil(cells.length * least * .84 / width));      // a long strip may be a little closer
        rows = Math.min(page ? 6 : 4, rows);
        art.set(route, 'data-close', null);
        lay(rows);
        // Large text in a low window: one row less, closer together, if that alone keeps the page from scrolling
        const over = () => root.scrollHeight > innerHeight;
        if (!page && rows > 1 && cells.length * rem * 1.2 / width < rows - 1 && over()) {
            art.set(route, 'data-close', '');
            lay(rows - 1);
            if (over()) { art.set(route, 'data-close', null); lay(rows); }
        }
        const due = cells.findIndex(cell => cell.matches('.due')), day = i => Calc.addDays(answer.rdd, i - due);
        // The first scrap of each month says which month it is. Pack, pickup and RDD have no room for it: then the next one does.
        const names = [];
        let name = '';
        cells.forEach((cell, i) => {
            if (i === 0 || day(i).getDate() === 1) name = day(i).toLocaleDateString('en-US', { month: 'short' });
            if (cell.matches('.load, .due, .pack')) return;
            names[i] = name;
            name = '';
        });
        cells.forEach((cell, i) => { if (names[i]) art.set(cell, 'data-month', names[i]); });
        // Under the strip its three captions stand in one line, a little smaller when they are long
        art.set(route, 'data-tight', null);
        const captions = route.querySelectorAll('.route-top span:not(.month), .route-ends span');
        if (innerWidth >= 960 && captions[captions.length - 1].offsetTop > captions[0].offsetTop + 4) art.set(route, 'data-tight', '');
        shorten();
        mark(cells);
    }
    // The key is one line under the captions. When its holidays are too long for that, it names as many as fit. The page keeps them all
    function shorten() {
        const key = $id('route-key'), item = [...key.children].find(el => / \(.+\)$/.test(el.textContent));
        if (!item || innerWidth < 960) return;
        const [, start, list] = item.textContent.match(/^(.*) \((.+)\)$/), names = list.split(', ');
        for (let n = names.length - 1; n >= 0 && key.scrollWidth > key.clientWidth; n--) art.set(item, 'data-short', n ? `${start} (${names.slice(0, n).join(', ')}, …)` : start);
    }
    function mark(cells = [...$id('route-days').children]) {
        // One piece in each row that the spread is in
        const spread = cells.filter(cell => cell.matches('.spread')), tops = [...new Set(spread.map(cell => cell.offsetTop))];
        const places = strips.map((strip, i) => {
            const part = spread.filter(cell => cell.offsetTop === tops[i]), last = part.at(-1);
            return last && { left: `${part[0].offsetLeft}px`, top: `${last.parentElement.offsetTop + last.offsetTop}px`, width: `${last.offsetLeft + last.offsetWidth - part[0].offsetLeft}px`, height: `${last.offsetHeight}px` };
        });
        strips.forEach((strip, i) => { strip.hidden = !places[i]; Object.assign(strip.style, places[i]); });
    }


    /* ---------- The page ---------- */

    // The message is written as large as the board has room for. The visitor's own wording can be longer than the board:
    // then it scrolls there and the rest of the page stays where it is
    let written;
    function write() {
        const text = $id('message-text'), board = text.parentElement, key = [text.textContent, board.clientWidth, innerHeight, App.type() in App.ownWording].join();
        if (key === written) return;
        written = key;
        art.set(text, 'data-own', App.type() in App.ownWording ? '' : null);
        art.set(text, '--say', '1');
        if (innerWidth < 960) return;
        const range = document.createRange(), room = board.getBoundingClientRect().bottom - parseFloat(getComputedStyle(board).paddingBottom) - art.foot() - text.getBoundingClientRect().top;
        for (const size of ['1.22', '1.16', '1.1', '1.05', '1']) {
            art.set(text, '--say', size);
            range.selectNodeContents(text);
            if (range.getBoundingClientRect().bottom - text.getBoundingClientRect().top <= room - 4) break;
        }
    }

    function settle() {
        write();
        fit();
        mark();
    }

    // The scissors look at the pointer, or at what the keyboard is on
    function look(x, y) {
        const places = eyes.map(eye => eye.getBoundingClientRect());
        eyes.forEach((eye, i) => {
            const { left, top, width, height } = places[i], dx = x - left - width / 2, dy = y - top - height / 2, far = Math.hypot(dx, dy) || 1, by = Math.min(width * .17, far / 14);
            eye.firstChild.style.transform = `translate(${(dx / far * by).toFixed(1)}px, ${(dy / far * by).toFixed(1)}px)`;
        });
    }

    Art.style('table', {
        enter(kit) {
            art = kit;
            sheet = document.querySelector('.order');
            hero = sheet.querySelector('.hero');
            route = $id('route');
            shown = written = null;
            box = art.add(hero, 'div', 'letters');
            disc = document.createElement('i');
            disc.className = 'disc';
            box.append(disc);
            drawing = art.add(hero, 'i', 'drawing');
            strips = [1, 2].map(() => art.add(route, 'i', 'strip', route.firstChild));
            const scissors = art.add(document.querySelector('.output'), 'div', 'scissors');
            eyes = ['one', 'two'].map(name => {
                const eye = document.createElement('i');
                eye.className = `eye ${name}`;
                eye.append(document.createElement('i'));
                scissors.append(eye);
                return eye;
            });
            let waiting = 0;
            art.on(window, 'pointermove', event => {
                cancelAnimationFrame(waiting);
                waiting = requestAnimationFrame(() => look(event.clientX, event.clientY));
            }, { passive: true });
            art.undo(() => cancelAnimationFrame(waiting));
            art.on(document, 'focusin', event => {
                const { left, top, width, height } = event.target.getBoundingClientRect();
                look(left + width / 2, top + height / 2);
            });
            art.watch(hero, settle);
            art.watch(route, () => { const answer = App.answer(); if (answer) days(answer); });
            const reader = new MutationObserver(write);
            reader.observe($id('message-text'), { childList: true, characterData: true, subtree: true });
            art.undo(() => reader.disconnect());
            document.fonts.ready.then(() => { written = null; drawn = ''; if (shown !== null) settle(); });
            findPapers();
        },
        /* A new date is put down on the page. The same date again, such as Enter pressed twice, leaves it alone,
           and a changed one can be read all the while */
        date(answer, fresh) {
            const first = !words, changed = build(answer);
            if (changed) sheet.classList.toggle('arrive', Boolean(words) && (fresh || !first) && art.moving());
            dress();
            if (answer) days(answer);
            settle();
        },
        look() {
            written = null;
            if (dyed !== art.color()) findPapers();      // only another color has other papers
            settle();
        },
        leave() {
            shown = null;
            words = null;
            papers = null;
            hero = null;
            sheet.classList.remove('arrive');
        }
    });
})();
