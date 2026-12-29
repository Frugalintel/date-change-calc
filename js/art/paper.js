/* CUT PAPER: the letters cut out for the date.
   css/art/paper.css does the rest. How a style's script works is in js/art.js. */
(() => {
    /* The two pictures of letters. For each piece: where it is (left, top), how wide with its shadow, and how wide
       the letter itself is, all in the units of the picture. `em` is how tall a letter is, `edge` the room around it.
       Big letters have a job in front: m for the month, d for the day. Small ones: w for the weekday, y for the year.
       The last character tells apart two cuts of the same letter. */
    const PIECES = {
        big: {
            width: 1480, height: 820, row: 199, edge: 18, em: 150, at: {
            'mAa': [0, 0, 135, 90.4], 'mAb': [143, 0, 134, 89.2], 'mBa': [285, 0, 130, 85.3], 'mCa': [423, 0, 133, 88.2], 'mDa': [564, 0, 132, 88.0],
            'mEa': [704, 0, 119, 74.7], 'mEb': [831, 0, 119, 74.4], 'mEc': [958, 0, 121, 76.8], 'mFa': [1087, 0, 122, 77.3], 'mGa': [1217, 0, 135, 90.0],
            'mHa': [0, 205, 131, 86.7], 'mIa': [139, 205, 84, 39.7], 'mJa': [231, 205, 118, 73.7], 'mLa': [357, 205, 121, 76.8], 'mMa': [486, 205, 161, 116.3],
            'mNa': [655, 205, 137, 92.8], 'mOa': [800, 205, 134, 89.9], 'mOb': [942, 205, 138, 93.2], 'mPa': [1088, 205, 128, 83.5], 'mRa': [1224, 205, 135, 90.5],
            'mRb': [0, 410, 135, 90.9], 'mSa': [143, 410, 128, 84.0], 'mTa': [279, 410, 135, 90.6], 'mUa': [422, 410, 135, 90.6], 'mUb': [565, 410, 134, 89.5],
            'mVa': [707, 410, 138, 93.7], 'mYa': [853, 410, 137, 92.3], 'd0a': [998, 410, 127, 82.9], 'd1a': [1133, 410, 96, 51.6], 'd2a': [1237, 410, 127, 82.4],
            'd3a': [0, 615, 127, 82.6], 'd4a': [135, 615, 131, 86.6], 'd5a': [274, 615, 130, 85.3], 'd6a': [412, 615, 127, 82.6], 'd7a': [547, 615, 124, 79.9],
            'd8a': [679, 615, 125, 80.5], 'd9a': [812, 615, 127, 82.2], 'd1b': [947, 615, 98, 53.9], 'd2b': [1053, 615, 123, 78.5], ',a': [1184, 615, 76, 31.2]
            }
        },
        small: {
            width: 1480, height: 336, row: 106, edge: 12, em: 75, at: {
            'wMa': [0, 0, 89, 58.1], 'wMb': [97, 0, 89, 58.6], 'wOa': [194, 0, 75, 44.9], 'wOb': [277, 0, 76, 45.0], 'wNa': [361, 0, 77, 46.4],
            'wNb': [446, 0, 75, 44.5], 'wDa': [529, 0, 74, 44.0], 'wDb': [611, 0, 74, 43.2], 'wAa': [693, 0, 76, 45.2], 'wAb': [777, 0, 74, 43.9],
            'wYa': [859, 0, 77, 46.1], 'wYb': [944, 0, 76, 45.0], 'wTa': [1028, 0, 76, 45.3], 'wTb': [1112, 0, 74, 43.9], 'wUa': [1194, 0, 76, 45.3],
            'wUb': [1278, 0, 75, 44.7], 'wEa': [1361, 0, 68, 37.3], 'wEb': [0, 112, 69, 38.2], 'wSa': [77, 112, 72, 42.0], 'wSb': [157, 112, 74, 43.3],
            'wWa': [239, 112, 91, 60.2], 'wWb': [338, 112, 91, 61.0], 'wHa': [437, 112, 74, 43.3], 'wHb': [519, 112, 73, 42.6], 'wRa': [600, 112, 76, 45.2],
            'wRb': [684, 112, 73, 42.7], 'wFa': [765, 112, 69, 38.6], 'wFb': [842, 112, 68, 37.8], 'wIa': [918, 112, 50, 19.9], 'wIb': [976, 112, 51, 20.1],
            'y0a': [1035, 112, 72, 41.4], 'y0b': [1115, 112, 71, 40.8], 'y1a': [1194, 112, 56, 25.8], 'y1b': [1258, 112, 58, 27.7], 'y2a': [1324, 112, 72, 41.2],
            'y2b': [0, 224, 72, 41.1], 'y3a': [80, 224, 72, 41.3], 'y3b': [160, 224, 72, 41.5], 'y4a': [240, 224, 74, 43.3], 'y4b': [322, 224, 74, 43.9],
            'y5a': [404, 224, 73, 42.6], 'y5b': [485, 224, 72, 42.0], 'y6a': [565, 224, 72, 41.3], 'y6b': [645, 224, 73, 42.2], 'y7a': [726, 224, 70, 40.0],
            'y7b': [804, 224, 72, 41.4], 'y8a': [884, 224, 71, 40.3], 'y8b': [963, 224, 71, 40.2], 'y9a': [1042, 224, 72, 41.1], 'y9b': [1122, 224, 72, 41.5],
            ',w': [1202, 224, 47, 16.8]
            }
        }
    };
    const TURN = [-1.5, 1.2, 2.2, -2, .6, -.8, 1.7], RISE = [0, .035, -.02, .02, -.035, .01];

    // Which piece to use for each letter. A letter that comes twice gets its other cut, and small ones take turns in color
    function cut(text, set, job) {
        const pieces = PIECES[set].at, used = {};
        let last = 'b';
        return [...text.toUpperCase()].map(letter => {
            if (letter === ' ') return { gap: .3 };
            let key = set === 'big' ? ',a' : ',w';
            if (letter !== ',' && set === 'small') {
                used[letter] = last = used[letter] ? (used[letter] === 'a' ? 'b' : 'a') : last === 'a' ? 'b' : 'a';
                key = job + letter + last;
            } else if (letter !== ',') {
                used[letter] = (used[letter] ?? -1) + 1;
                key = [...'abc'].slice(0, used[letter] + 1).reverse().map(way => job + letter + way).find(name => pieces[name]);
            }
            return { set, letter, piece: pieces[key], comma: letter === ',' };
        });
    }
    // Lays pieces side by side. `scale` is the size of these letters next to the others in the row
    function lay(row, pieces, scale = 1) {
        pieces.forEach((item, i) => {
            if (item.gap) { row.width += item.gap * scale; return; }
            const { em } = PIECES[item.set];
            row.letters.push({ ...item, scale, left: row.width, turn: item.comma ? 0 : TURN[i % 7], rise: item.comma ? .66 : RISE[i % 6] });
            row.width += (item.piece[3] + (item.set === 'big' ? 7 : 3.5)) / em * scale;
        });
        return row;
    }

    const $id = id => document.getElementById(id);
    let art, screen, hero, letters, rows, shown;
    let here = false;       // the pictures of the letters are loaded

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
        const first = lay({ letters: [], width: 0 }, cut(weekday, 'small', 'w'));
        const second = lay({ letters: [], width: 0 }, [...cut(`${month} `, 'big', 'm'), ...cut(day, 'big', 'd')]);
        second.main = second.width;         // without the year, which is half as tall
        second.width += .2;
        lay(second, cut(year, 'small', 'y'), .5);
        rows = [first, second];
        rows.forEach((row, r) => row.letters.forEach((item, i) => {
            item.el = document.createElement('i');
            // A letter that was already there stays lying where it is. Only the others are put down (.new)
            item.el.className = `${item.set} ${last?.[r].letters[i]?.letter === item.letter ? '' : 'new'}`;
            item.el.style.setProperty('--i', i + r * 4);
            letters.append(item.el);
        }));
        return true;
    }

    // The real date is hidden only while there are cut out letters to see in its place
    function dress() {
        art.set(hero, 'data-laid', rows ? '' : null);       // fit() has a place for the date, cut out or not
        art.set(hero, 'data-cut', here && rows ? '' : null);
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

    // Puts a row of pieces on the page. `size` is how tall its tallest letters are, `top` where they start
    function place(row, size, top) {
        row.letters.forEach(({ el, set, piece: [x, y, wide], scale, left, turn, rise }) => {
            const { width, height, row: tall, edge, em } = PIECES[set];
            const unit = size * scale / em, px = n => `${(n * unit).toFixed(2)}px`;
            Object.assign(el.style, {
                left: `${(left * size - edge * unit).toFixed(2)}px`,
                top: `${(top + size * (1 - scale) + rise * size * scale - edge * unit).toFixed(2)}px`,
                width: px(wide), height: px(tall), rotate: `${turn}deg`,
                backgroundSize: `${px(width)} ${px(height)}`, backgroundPosition: `${px(-x)} ${px(-y)}`
            });
        });
    }

    /* Sizes the date to the room it has: as wide as the sky left of the message, down to the strip with the pickup spread,
       and clear of the sun. In a single column only the width counts, and the letters make their own height. */
    function fit() {
        if (!rows) return;
        const [first, second] = rows, wide = innerWidth >= 960;
        const from = hero.querySelector('h2').offsetHeight + 8, width = hero.clientWidth;
        const [sun, spread] = [...document.querySelectorAll('.stats > div + div')].map(el => ({ left: el.offsetLeft - hero.offsetLeft, top: el.offsetTop - hero.offsetTop, size: el.offsetHeight }));
        const end = wide ? Math.min(hero.clientHeight, spread.top - 2) : Infinity;
        // In a single column the sun is beside the date on a tablet and further down on a phone
        const beside = !wide && sun.top < 20;
        const sunLeft = wide || beside ? sun.left + sun.size * .05 : Infinity, sunEnd = sun.top + sun.size * .88;
        let size = width / second.width, small, top, line;
        const layout = () => {
            const spare = wide ? Math.max(0, end - from - size * 1.75) : 0;
            small = Math.min(size * (wide ? .52 : .6) + spare * .35, size * .8, (Math.min(sunLeft, width) - 4) / first.width);
            top = wide ? from + Math.max(0, end - from - small - size * 1.24) * .55 : from;
            line = top + small + size * .19;
            const under = beside ? Math.max(0, sunEnd - line) : 0;
            top += under / 2;
            line += under;
        };
        // The big letters, or the year, only reach under the sun where they start below it
        const fits = () => line + size * 1.04 <= end && (second.main * size < sunLeft || line > sunEnd) && (second.width * size < sunLeft || line + size * .5 > sunEnd);
        layout();
        while (wide && size > 40 && !fits()) { size *= .98; layout(); }
        place(first, small, top);
        place(second, size, line);
        const set = (name, value) => art.set(hero, name, `${value.toFixed(1)}px`);
        set('--weekday-size', small); set('--weekday-at', top);
        set('--date-size', size); set('--date-at', line);
        set('--tall', line + size * 1.08);
    }

    const over = () => document.documentElement.scrollHeight - innerHeight;

    /* The visitor's own wording can be longer than the paper, and so can the blanks of a long message above marked boxes.
       Then it scrolls inside the message, so the road and the tags stay in view. An answer in the wording that comes with
       the page always shows in full. The height goes through a variable that only paper.css reads, so print shows long
       wording in full too */
    function trim() {
        const text = $id('message-text'), message = text.parentElement, wide = innerWidth >= 960, rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
        art.set(text, '--most', null);
        if (wide && (App.type() in App.ownWording || !App.answer())) {
            const extra = over(), room = text.offsetHeight - extra;
            if (extra > 0 && room > rem() * 9) art.set(text, '--most', `${room - 1}px`);
        }
        // On a phone a short message would squeeze its woven border, so there the border is cut off instead
        art.set(message, 'data-short', !wide && message.offsetHeight < rem() * 17.5 ? '' : null);
    }

    // "Copied" is stamped beside the first dates that have a line of their own, such as "Pickup: 07/15/2026". There is always room
    function stamp() {
        const text = $id('message-text'), date = [...text.querySelectorAll('b')].find(b => /: $/.test(b.previousSibling?.data)), half = document.querySelector('.stamp').offsetHeight / 2;
        const top = date && Math.max(text.offsetTop + 10, date.offsetTop + parseFloat(getComputedStyle(text).lineHeight) * 1.25 - half);     // clear of Edit wording
        art.set(text.parentElement, '--stamp-at', date ? `${Math.round(top)}px` : null);
    }

    function settle() {
        trim();
        stamp();
        fit();
        // When the page is taller than the window, the message keys stay in view on their own strip of ground
        art.set(document.documentElement, 'data-tall', String(over() > 1));
    }

    Art.style('paper', {
        enter(kit) {
            art = kit;
            screen = document.querySelector('.screen');
            hero = screen.querySelector('.hero');
            shown = null;
            letters = art.add(hero, 'div', 'letters');
            art.watch(screen, settle);
            art.watch(hero, settle);
            const words = new MutationObserver(stamp);      // another message, or another wording
            words.observe($id('message-text'), { childList: true });
            art.undo(() => words.disconnect());
            document.fonts.ready.then(() => { if (shown !== null) settle(); });
            findLetters();
        },
        /* A new date is put down on the page. The same date again, such as Enter pressed twice, leaves it alone,
           and a changed one can be read all the while */
        date(answer, fresh) {
            const first = !rows, changed = build(answer);
            if (changed) screen.classList.toggle('arrive', Boolean(rows) && (fresh || !first) && art.moving());
            dress();
            settle();
        },
        look() { findLetters(); settle(); },
        leave() {
            shown = null;
            rows = null;
            screen.classList.remove('arrive');
        }
    });
})();
