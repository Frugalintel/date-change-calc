/* BORING, STYLE 3: THE BREAK ROOM FRIDGE
   Puts the pictures behind the page's own boxes and keys, prints the date and the line of the trip, lets the two sheets come onto the door,
   and rubs the marker off the white board a little with every press.
   css/boring/fridge.css has the places. Loaded and called by js/art.js, which also explains `art`. */
(() => {
    // Back to front. `above` and `below` are the fridge going on in tall windows, `left` and `right` the kitchen in wide ones
    const PICTURES = ['left', 'right', 'above', 'below', 'base', 'fields', 'pen', 'paper', 'memo', 'sheet', 'pinl', 'pinr', 'pin', 'grain'];
    // The magnets that are keys, each as two pictures: standing off the door (up) and pressed flat (down). The second ones come with an answer
    const MAGNETS = ['check', 'settings'], ANSWER = ['copy', 'reply', 'edit', 'simple', 'osnp', 'osp', 'isp', 'isnp', 'dpsr'];
    const WIDE = 700, DATE = 698.5;       // units on the sheet: how long the line of the trip is, how wide the date is
    // What stands in for the page's words on the board. Until these are here the words are written with the letters of the page
    const SIGNS = ['fields', 'calc', 'marks'], WORDS = ['labels'];
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const phone = () => root.dataset.color.endsWith('phone');       // css/boring/fridge.css has a layout of its own for these, where a unit is a pixel
    const days = (from, to) => Math.round((to - from) / 864e5);

    let art, line, ruler, kept, printed, shown, bits, fitted, drawn;

    const sheet = () => document.querySelector('.order');
    // How many pixels one unit of the picture has
    const unit = () => parseFloat(getComputedStyle(sheet()).getPropertyValue('--k')) || 1;


    /* ---------- The board ----------
       Calculate, Clear, the two calendars and Off / On of Alaska are written in marker, and every press takes a little of it away: a finger
       draws the ink out near the place that was pressed, one more finger with each of the first presses, and after 40 it is as worn as it gets.
       Each is a pile of ready pictures, and a press only changes how clear they are. From the bottom:
         e     the strong second go of the pen     p0 p1 ..  pieces of it that finger 0, 1 .. takes away
         h     a gray cloud, from many fingers     w         the words, which always stay readable
         d0 d1 ..  the ink that finger 0, 1 .. drags along
       Off and On were written once only: these words are e, and there is no w. They have the two rings under them.
       Counted for as long as the page is open and kept nowhere, so a reload is a clean board. */
    const MOST = 40;
    // `fingers`: where each one goes, in units of the picture. `words`, `strong`: how clear w and e still are in the end
    const THINGS = {
        calc: { key: '#calculate', words: .97, strong: .32, fingers: [[413, 590], [180, 599], [276, 557], [300, 602], [471, 555], [150, 558], [372, 555], [465, 586]] },
        clear: { key: '#reset', words: .99, strong: .32, fingers: [[467, 671], [416, 658], [429, 680], [481, 653]] },
        cal1: { key: '[data-calendar="packDate"]', words: .93, strong: .1, fingers: [[472, 195], [456, 179], [459, 210], [483, 173]] },
        cal2: { key: '[data-calendar="loadDate"]', words: .93, strong: .1, fingers: [[461, 279], [476, 261], [451, 295], [453, 259]] },
        ak: { key: '#alaska-toggle', strong: 1, fingers: [[349, 431], [417, 430], [329, 415]] }
    };
    const presses = {};         // thing: how often it was pressed
    const order = {};           // thing: its fingers, in the order they came
    const parts = {};           // thing: its pictures, by name

    function smear(name) {
        const { words, strong, fingers } = THINGS[name], part = parts[name], count = Math.min(presses[name] || 0, MOST), came = order[name] ||= [];
        const worn = 1 - (1 - count / MOST) ** 1.7;
        const less = phone() ? words ? .42 : .12 : 1;        // the letters are smaller there, and are to stay as easy to read
        const clear = (at, value) => { if (part[at]) part[at].style.opacity = value.toFixed(3); };
        if (words) clear('w', phone() ? 1 : 1 - (1 - words) * worn);
        clear('h', count ? (.16 + .84 * ((count - 1) / (MOST - 1)) ** .75) * less : 0);
        const e = 1 - (1 - strong) * worn;
        clear('e', e);
        fingers.forEach((place, i) => {
            const after = came.includes(i) ? count - came.indexOf(i) : 0;          // presses since this finger came, with that one
            const drawn = after > 0 ? Math.min(1, .72 + .28 * ((after - 1) / (MOST - fingers.length)) ** .75) : 0;
            clear(`d${i}`, drawn * less);
            clear(`p${i}`, e * (1 - drawn));
        });
        if (name === 'ak') part.box.style.setProperty('--ring', (1 - .4 * worn).toFixed(3));
    }
    // `at`: where it was pressed. The finger nearest to that place comes first. Without a place, from the keyboard, they come in turn
    function rub(name, at) {
        const { fingers } = THINGS[name], came = order[name] ||= [], left = fingers.map((place, i) => i).filter(i => !came.includes(i));
        presses[name] = (presses[name] || 0) + 1;
        document.querySelectorAll('.smear [data-now]').forEach(el => el.removeAttribute('data-now'));
        const soft = !sheet().hasAttribute('data-drop');        // Enter in a box: the sheets are on their way already
        if (left.length) {
            let finger = left[0];
            if (at) {
                const box = parts[name].box.getBoundingClientRect(), wide = parts[name].box.offsetWidth, [x, y, w] = ['--x', '--y', '--w'].map(value => parseFloat(getComputedStyle(parts[name].box).getPropertyValue(value)));
                const far = i => Math.hypot(x + (at.x - box.left) / wide * w - fingers[i][0], y + (at.y - box.top) / wide * w - fingers[i][1]);
                finger = left.reduce((best, i) => far(i) < far(best) ? i : best);
            }
            came.push(finger);
            if (soft) ['d', 'p'].forEach(kind => parts[name][kind + finger]?.setAttribute('data-now', ''));
        } else if (soft) parts[name].e.setAttribute('data-now', '');
        smear(name);
    }
    function board(device) {
        for (const [name, { key, fingers, words }] of Object.entries(THINGS)) {
            const box = art.add(device, 'div', `smear smear-${name}`), part = parts[name] = { box }, all = fingers.map((place, i) => i);
            const add = at => { part[at] = art.add(box, 'i', `s-${at}`); };
            if (name === 'ak') ['r0', 'r1'].forEach(add);
            add('e');
            all.forEach(i => add(`p${i}`));
            add('h');
            if (words) add('w');
            all.forEach(i => add(`d${i}`));
            smear(name);
            /* A mouse smears when it goes down, and a finger on glass when it is a tap and not the start of scrolling. Keys give a click without either */
            let counted = false;
            const button = document.querySelector(key);
            art.on(button, 'pointerdown', e => { counted = e.pointerType !== 'touch' && e.button === 0; if (counted) rub(name, { x: e.clientX, y: e.clientY }); });
            art.on(button, 'click', e => { if (!counted) rub(name, e.detail ? { x: e.clientX, y: e.clientY } : null); counted = false; });
            art.on(button, 'keydown', e => { counted = e.repeat && e.key === 'Enter'; });       // held down it clicks again and again, and is one press
        }
        // Enter in a box is Calculate too (js/app.js has taken it by now, or it was meant for something else)
        art.on(document, 'keydown', e => { if (e.key === 'Enter' && !e.repeat && e.defaultPrevented && !document.querySelector('dialog[open]') && $('calendar').hidden && !e.target.closest?.('.calendar, dialog')) rub('calc'); });
    }

    /* On a phone the marks are inside the keys they belong to, and the six magnets in the bar at the foot of the window, because there the page
       grows with its words. On the door of a computer all of it lies in .device, in the order it was made */
    function place() {
        if (!phone()) return document.querySelector('.device').append(...bits);
        for (const [name, { key }] of Object.entries(THINGS)) document.querySelector(key).append(parts[name].box);
        $('types').prepend(...bits.filter(el => el.matches(['.ring', ...ANSWER.slice(3).flatMap(name => [`.up-${name}`, `.down-${name}`])].join())));
    }

    /* The painted words take the place of the written ones while they are here (data-drawn). Not with larger text, and not where data/transit.js
       has other numbers for Alaska than the picture: then only the signs are painted. js/art.js sets a picture that is late to "none" */
    function painted() {
        const here = names => names.every(name => !['', 'none'].includes(root.style.getPropertyValue(`--b-${name}`)));
        const same = Look.now.size === '1' && ['+5 days', '+16 days'].every((words, i) => document.querySelectorAll('.region-key b')[i].textContent === words);
        const now = !here(SIGNS) ? null : same && here(WORDS) ? 'all' : '';
        if (root.getAttribute('data-drawn') !== now) art.set(root, 'data-drawn', now);
        // Which of these are still on their way on a slow line: until then the keys and papers have plain colors (data-late in css/boring/fridge.css)
        const late = ['base', 'keys', 'mag', 'sheet', 'msg'].filter(name => root.style.getPropertyValue(`--b-${name}`) === 'none').join(' ') || null;
        if (root.getAttribute('data-late') !== late) art.set(root, 'data-late', late);
    }


    /* ---------- The date sheet ---------- */

    /* The date fills the sheet. A long one is smaller, and then a little narrower, always on one line. Not worked out again for the same date:
       that is what a person who presses Calculate many times on a slow phone would wait for */
    function fitDate(again) {
        const box = $('delivery-date'), date = box.querySelector('.rdd-date');
        const same = date && [date.textContent, unit(), ...phone() ? [getComputedStyle(box).fontSize, box.clientWidth, getComputedStyle(date).getPropertyValue('--lines')] : []].join();
        if (same && same === fitted && !again) return;
        fitted = same;
        ['--fit', '--squeeze'].forEach(name => art.set(box, name, 1));
        if (!date) return;
        if (phone()) return stackDate(date);
        const padding = 10, width = () => date.offsetWidth / unit() - padding;
        const wide = width();
        if (!(wide > 0)) return;
        const fit = Math.min(1, DATE / wide / .9);
        art.set(box, '--fit', fit.toFixed(4));
        art.set(box, '--squeeze', Math.min(1.0215, DATE / (fit < 1 ? width() : wide)).toFixed(4));
    }

    /* On a phone the date takes two lines, or one where that is larger. The stylesheet says how large it can be (--most) and breaks it where it is
       full, so here is only how wide the longer line is: "August 2," over "2027", or "September" over "30, 2026" where the day would make the
       first line too long. On a phone on its side (--lines: 1) it is always one line */
    function stackDate(date) {
        const room = $('delivery-date').clientWidth, range = document.createRange(), [text, year] = [date.firstChild, date.lastChild.firstChild], gap = text.data.indexOf(' ');
        const width = (from, start, to, end) => { range.setStart(from, start); range.setEnd(to, end); return range.getBoundingClientRect().width; };
        date.style.whiteSpace = 'nowrap';
        const low = getComputedStyle(date).getPropertyValue('--lines') === '1';
        const whole = width(text, 0, year, year.length), month = width(text, 0, text, gap), rest = width(text, gap + 1, year, year.length), first = width(text, 0, text, text.length);
        date.style.whiteSpace = '';
        if (!whole) return;
        const large = parseFloat(getComputedStyle(date).fontSize), fit = wide => (room - 2) / (wide + large * .06);      // .06 is room for the ink
        // The day stays with its month, and one line is good, even if that is a little smaller
        const apart = Math.min(1, fit(Math.max(month, rest))), day = Math.min(1, fit(first)), stacked = day > .7 * apart ? day : apart, one = Math.min(low ? 1 : 1.8, fit(whole));
        art.set($('delivery-date'), '--fit', (low || one > .92 * stacked ? one : stacked).toFixed(4));
    }

    /* The line of the trip: a thin one from the pack date to the pickup, then a thick one to the RDD, with a mark for each day.
       The first part is never shorter than the words under it, so a pack date the day before still has room.
       Packed on the day of the pickup there is no length to draw, only the words */
    function rule(answer, again) {
        if (!answer) return;
        const before = answer.pack ? days(answer.pack, answer.load) : 0, after = days(answer.load, answer.rdd);
        const [words, load, rdd] = ['pack', 'load', 'rdd'].map(name => document.querySelector(`.trip-stop.trip-${name}`).offsetWidth / unit()), wide = phone() ? $('trip-line').clientWidth : WIDE;
        const most = $('trip').dataset.room === 'little' ? 300 : 160;           // more words under the line need more of it
        const first = answer.pack ? Math.min(phone() ? Math.max(words + 6, wide - load - rdd - 12) : most / WIDE * wide, Math.max(112 / WIDE * wide, wide * before / (before + after), words + 14)) : 0;
        const same = [before, after, wide, first, load, rdd, $('trip-days').textContent].join();
        if (same === drawn && !again) return;
        drawn = same;
        const step = (wide - first) / after, marks = Array.from({ length: Math.max(0, after - 1) }, (_, i) => `M${(first + step * (i + 1)).toFixed(1)} 6v6`).join('');
        const ends = [...before > 0 ? [1.5] : [], first + 1.5, wide - 1.5].map(at => `M${at.toFixed(1)} 0v14.5`).join('');
        line.innerHTML = `<svg viewBox="0 0 ${wide} 16" fill="none" stroke="currentColor">${before > 0 ? `<path stroke-width="2" d="M2 12H${first.toFixed(1)}"/>` : ''}<path stroke-width="5" d="M${first.toFixed(1)} 12H${wide}"/><path stroke-width="1.5" d="${marks}"/><path stroke-width="3" d="${ends}"/></svg>`;
        art.set($('trip-line'), '--first', first.toFixed(1));
        if (phone()) between(first, wide);
    }
    /* On a phone the length of the trip stands between the dates of the pickup and the RDD, in one or two lines. Where that is too narrow, it
       has a line of its own under them */
    function between(first, wide) {
        const length = $('trip-days'), range = document.createRange(), at = name => document.querySelector(name).offsetWidth;
        const from = first + at('.trip-stop.trip-load') + 7, room = wide - at('.trip-stop.trip-rdd') - 7 - from;
        art.set(length, 'data-between', '');
        art.set(length, '--between', from.toFixed(1));
        art.set(length, '--between-wide', room.toFixed(1));
        range.selectNodeContents(length);
        const { width, height } = range.getBoundingClientRect(), one = document.querySelector('.trip-stop.trip-load').offsetHeight / 2;
        if (width <= room + 1 && height <= 2.4 * one) return;
        ['data-between', '--between', '--between-wide'].forEach(name => art.set(length, name, null));
    }

    // An empty line in the message is a small gap on the sheet. The words stay the same, only wrapped
    function wrapLines() {
        [...$('message-text').childNodes].filter(node => node.nodeType === 3 && node.data.trim()).forEach(node => node.replaceWith(...node.data.split(/(\n\s*\n)/).filter(Boolean).map(text => {
            if (!text.trim()) return document.createTextNode(text);     // the empty line
            return Object.assign(document.createElement('span'), { className: 'typed', textContent: text });
        })));
    }
    const unwrapLines = () => $('message-text').querySelectorAll('.typed').forEach(words => words.replaceWith(...words.childNodes));

    /* A message that is too long for its sheet, or in larger letters, gets a longer sheet, as far as there is door below it (--extra, in units
       of the picture; --spare where something else hangs there). On a phone the sheet grows with its words anyway */
    function lengthen() {
        const text = $('message-text'), k = unit(), words = document.createRange();
        if (phone() || !text.offsetWidth) return art.set(text, '--extra', null);
        const now = getComputedStyle(text), px = name => parseFloat(now.getPropertyValue(name)) || 0;
        words.selectNodeContents(text);
        const need = (words.getBoundingClientRect().height + px('padding-top') + px('padding-bottom')) / k - 224;
        const spare = px('--spare') || (document.querySelector('.device').offsetHeight - text.offsetTop - px('border-top-width')) / k - 233;
        art.set(text, '--extra', need > 0 && spare > 0 ? Math.min(need + .5, spare).toFixed(1) : null);
    }
    // Is there more of the message below what the sheet shows
    function more() {
        const text = $('message-text');
        art.set(text, 'data-more', text.scrollHeight - text.scrollTop > text.clientHeight + 3 ? '' : null);
    }
    // The small line on the copy key is only shown when it says something the page doesn't, such as that copying was blocked
    const quiet = () => art.set($('copy-dates'), 'data-note', /^(RDD |Needs |Check the dates)/.test($('copy-note').textContent) ? 'quiet' : 'shown');

    function follow(id, run) {
        const watcher = new MutationObserver(run);
        watcher.observe($(id), { childList: true, characterData: true, subtree: true });
        art.undo(() => watcher.disconnect());
        run();
    }

    /* A date typed in words, such as "September 30, 2027", or a very long number runs into the weekday or the unit in the same box.
       js/app.js writes a short date when the box is left. Until then the stylesheet hides that word (data-long) */
    function long(input) {
        const field = input.closest('.field'), beside = field.querySelector('.day, .unit');
        art.set(field, 'data-long', null);
        if (input.value.length < 5 || !beside.textContent.trim()) return;
        const { fontFamily, fontSize, fontWeight, paddingLeft } = getComputedStyle(input);
        Object.assign(ruler.style, { fontFamily, fontSize, fontWeight });
        ruler.textContent = input.value;
        const words = document.createRange();
        words.selectNodeContents(beside);
        if (input.getBoundingClientRect().left + parseFloat(paddingLeft) + ruler.offsetWidth + 6 > words.getBoundingClientRect().left) art.set(field, 'data-long', '');
    }

    // The two sheets come onto the door once for each date: when the first one is there, and with Calculate if it changed since
    function drop(date) {
        // While they come they are not stopped, also when Calculate is pressed or the last digit of the distance changes the date on it
        if (date && sheet().getAnimations().some(move => move.playState === 'running')) return;
        // Nor is the truck, for the same date
        if (date && date === printed && $('trip').classList.contains('go')) return;
        const both = [sheet(), $('message-text')];
        both.forEach(el => art.set(el, 'data-drop', null));
        if (!date || date === printed || !art.moving()) return;
        void sheet().offsetWidth;       // starts them again
        document.querySelectorAll('.smear [data-now]').forEach(el => el.removeAttribute('data-now'));       // the rubbed ink is there at once: not everything at the same time
        const start = () => both.forEach(el => art.set(el, 'data-drop', ''));
        // On a phone from the next frame on, because the page first measures where the answer is, to scroll to it
        if (phone()) requestAnimationFrame(() => { if (date === printed && root.dataset.art === 'fridge') start(); });
        else start();
    }

    // The sheets hang and the truck has arrived, or both were stopped by print or by the setting for motion. They don't start again then
    function dropped(e) {
        const ours = name => /^(drop|ride)/.test(name);
        if (ours(e.animationName) && !sheet().getAnimations({ subtree: true }).some(move => ours(move.animationName) && move.playState === 'running')) [sheet(), $('message-text')].forEach(el => art.set(el, 'data-drop', null));
    }
    // After a change of the window, the look or the letters
    function measure() {
        fitDate(true);
        rule(shown, true);
        lengthen();
        more();
        document.querySelectorAll('.well input').forEach(long);
    }

    Art.style('fridge', {
        enter(kit) {
            art = kit;
            printed = shown = fitted = drawn = null;
            const device = document.querySelector('.device');
            PICTURES.forEach(name => art.add(device, 'i', `pic pic-${name}`));
            MAGNETS.forEach(name => ['up', 'down'].forEach(way => art.add(device, 'i', `${way} ${way}-${name}`)));
            ANSWER.forEach(name => ['up', 'down'].forEach(way => art.add(device, 'i', `${way} ${way}-${name} with-answer`)));
            art.add(device, 'i', 'ring');
            board(device);
            art.add(device, 'i', 'veil');
            bits = [...device.querySelectorAll(':scope > .art-bit')];
            place();
            // On a phone the page grows with its words, so the handle of the door and what lies around the board need to know where it begins and ends, and how wide it is
            const hung = document.querySelector('.controls');
            art.watch(hung, () => {
                const places = phone() ? [hung.offsetTop, hung.offsetTop + hung.offsetHeight, hung.offsetWidth] : [null, null, null];
                document.querySelectorAll('.pic-base, .pic-pen, .pic-memo, .pic-paper, .veil, .source').forEach(el => ['--from', '--hung', '--broad'].forEach((name, i) => art.set(el, name, places[i])));
            });
            const late = new MutationObserver(painted);
            late.observe(root, { attributes: true, attributeFilter: ['style'] });
            art.undo(() => late.disconnect());
            painted();
            line = art.add($('trip-line'), 'div', 'line', $('trip-line').firstChild);
            art.undo(unwrapLines);
            let before;
            follow('message-text', () => {
                const text = $('message-text');
                if (text.textContent !== before) text.scrollTop = 0;         // another message starts at its first line
                before = text.textContent;
                wrapLines();
                lengthen();
                more();
            });
            art.on($('message-text'), 'scroll', more);
            follow('copy-note', quiet);
            follow('check-open-label', () => art.set($('check-open'), 'data-long', $('check-open-label').textContent.length > 11 ? '' : null));        // "Back to results"
            ruler = art.add(device, 'span', 'ruler');
            document.querySelectorAll('.well input').forEach(input => {
                art.on(input, 'input', () => long(input));
                art.on(input, 'blur', () => long(input));
                const day = $(`${input.id}-day`);
                if (day) follow(day.id, () => long(input));
            });
            ['animationend', 'animationcancel'].forEach(type => art.on(sheet(), type, dropped));
            art.on(document.fonts, 'loadingdone', measure);     // on a slow line the letters can come after the page is shown
            // A larger window or a denser screen gets the larger pictures, and a phone its own
            kept = root.dataset.color;
            const now = () => artStyle('fridge').color(Look.options(), Look.now.size);
            art.on(window, 'resize', () => { if (now() !== kept) Look.apply(); else measure(); });
        },
        date(answer, fresh) {
            const date = answer && Calc.toUS(answer.rdd);
            fitDate();
            rule(answer);
            if (fresh || !answer) drop(answer ? date : null);
            if (fresh || !answer) printed = date;
            shown = answer;
        },
        look() {
            kept = root.dataset.color;
            place();
            painted();
            measure();
        },
        leave() { art = line = ruler = shown = bits = null; }
    });
})();
