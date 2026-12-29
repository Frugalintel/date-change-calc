/* SIDEWALK CHALK: draws the letters of the date.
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
    let art, hero, stats, letters, trip, wear, sway, words, shown;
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
            const wideFacts = Math.max(...[...stats.children].map(el => el.offsetLeft + el.offsetWidth)) - stats.firstElementChild.nextElementSibling.offsetLeft;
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

    // A long note may reach the light over the trip, or the puddle. Then that one isn't there. Its upper .85rem is only specks
    function makeRoom() {
        const css = getComputedStyle(document.documentElement), size = name => parseFloat(css.getPropertyValue(name)) * rem();
        const last = [...document.querySelectorAll('#notes:not([hidden]) li:not(.rdd-moved)')].pop(), top = trip.getBoundingClientRect().top + size('--sunk') - size('--mid-tall');
        art.set(document.body, 'data-low-note', wide() && last && last.getBoundingClientRect().bottom > top + rem() * .85 ? '' : null);
    }

    function settle() {
        write();
        fit();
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
            trip = $id('trip');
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
