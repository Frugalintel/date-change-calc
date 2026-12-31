/* BORING, STYLE 1: THE BEIGE MACHINE
   Puts the pictures behind the page's own boxes and keys, prints the date and the ruler, and feeds the slip out.
   css/boring/machine.css has the places. Loaded and called by js/art.js, which also explains `art`. */
(() => {
    // The pictures, back to front. Where each lies is in the stylesheet
    const PICTURES = ['desk', 'machine', 'tray', 'sheet', 'shade'];
    // One small picture for each pressed key, cut from the picture `down` or `copydown`. The stylesheet shows it while its key is down
    const KEYS = ['check', 'settings', 'pack', 'pickup', 'switch', 'calc', 'clear', 'simple', 'osnp', 'osp', 'isp', 'isnp', 'dpsr', 'copy', 'reply', 'edit'];
    const STICKERS = { asset: ['ASSET NO.', '00417'], inspect: ['INSPECTED', 'NO. 12'], name: ['DESK 4'] };
    const WIDE = 682, DATE = 691;       // units on the slip: how long the ruler is, how wide the date can be
    const phone = () => document.documentElement.dataset.color.endsWith('phone');       // part 9 of css/boring/machine.css, where a unit is a pixel
    const $ = id => document.getElementById(id);
    const days = (from, to) => Math.round((to - from) / 864e5);

    let art, words, ruler, kept, printed, shown;

    const slip = () => document.querySelector('.order');
    // How many pixels one unit of the picture has
    const unit = () => parseFloat(getComputedStyle(slip()).getPropertyValue('--k')) || 1;

    /* The date fills the slip. A long one is first a little narrower, then smaller, and always on one line */
    function fitDate() {
        const date = $('delivery-date').querySelector('.rdd-date');
        art.set(slip(), '--fit', 1);
        if (phone()) return date && stackDate(date);
        const wide = date ? date.offsetWidth / unit() - 20 : 0;      // 20 of it is room for the ink at both ends
        if (wide <= 0) return;
        const narrow = wide * .935 > DATE ? Math.max(.87, DATE / wide) : .935;
        art.set(slip(), '--narrow', narrow.toFixed(4));
        art.set(slip(), '--fit', Math.min(1, DATE / (wide * narrow)).toFixed(4));
    }

    /* On a phone the date takes two lines, or one where that is larger. The stylesheet says how large it can be (--most) and
       breaks it where it is full, so here is only how wide the longer line is: "August 2," over "2027", or "September" over "30, 2026"
       where the day would make the first line too long */
    function stackDate(date) {
        const room = $('delivery-date').clientWidth, range = document.createRange(), [text, year] = [date.firstChild, date.lastChild.firstChild], gap = text.data.indexOf(' ');
        const width = (from, start, to, end) => { range.setStart(from, start); range.setEnd(to, end); return range.getBoundingClientRect().width; };
        date.style.whiteSpace = 'nowrap';
        const one = width(text, 0, year, year.length);
        const month = Math.max(width(text, 0, text, gap), width(text, gap + 1, year, year.length)), day = Math.max(width(text, 0, text, text.length), width(year, 1, year, year.length));
        date.style.whiteSpace = '';
        const fit = wide => (room - 2) / (wide + parseFloat(getComputedStyle(date).fontSize) * .09);     // .09 is room for the ink
        // The day stays with its month, and one line is good, even if that is a little smaller
        const apart = Math.min(1, fit(month)), whole = Math.min(1, fit(day)), stacked = whole > .74 * apart ? whole : apart, line = Math.min(1.8, fit(one));
        if (one > 0) art.set(slip(), '--fit', (line > .8 * stacked ? line : stacked).toFixed(4));
    }

    /* The ruler: one mark for each day, long ones at the pack date, the pickup and the RDD.
       The first part is never shorter than the words under it, so a pack date the day before still has room. Packed on the
       day of the pickup there is no length to draw, only the words */
    function rule(answer) {
        if (!answer) return;
        const before = answer.pack ? days(answer.pack, answer.load) : 0, after = days(answer.load, answer.rdd);
        const label = document.querySelector('.trip-stop.trip-pack').offsetWidth / unit(), wide = phone() ? $('trip-line').clientWidth : WIDE;
        const first = answer.pack ? Math.min(.44 * wide, Math.max(wide * before / (before + after), label + 4)) : 0;
        const mark = (at, high) => `M${at.toFixed(1)} ${high ? 0 : 17}V26`;
        const part = (from, to, count) => {
            // Only when the marks would touch each other is there one for a week and not for a day
            const step = (to - from) / count < 5 ? 7 : 1;
            let marks = mark(from, true) + mark(to, true);
            for (let day = step; day < count; day += step) marks += mark(from + (to - from) * day / count);
            return marks;
        };
        ruler.innerHTML = `<svg viewBox="0 0 ${wide} 30" fill="none" stroke="currentColor" stroke-width="2.2"><path d="${before > 0 ? `${part(0, first, before)}M0 26H${first.toFixed(1)}` : ''}${part(first, wide, after)}"/><path stroke-width="5" d="M${(first - 1.1).toFixed(1)} 26.5H${wide + 1.1}"/></svg>`;
        art.set($('trip-line'), '--first', first.toFixed(1));
        if (phone()) between(wide);
    }

    // On a phone the length of the trip stands between the two dates where there is room, and else under them
    function between(wide) {
        const length = $('trip-days'), box = name => document.querySelector(`.trip-stop.trip-${name}`), range = document.createRange();
        const from = box('load').offsetLeft + box('load').offsetWidth, to = wide - box('rdd').offsetWidth;
        art.set(length, 'data-between', '');        // on one line, to see how long that is
        range.selectNodeContents(length);
        const fits = range.getBoundingClientRect().width + 16 <= to - from;
        art.set(length, 'data-between', fits ? '' : null);
        art.set(length, '--between', fits ? ((from + to) / 2).toFixed(1) : null);
    }

    // An empty line in the message is a small gap on the pad. The words stay the same, only wrapped
    function wrapLines() {
        [...$('message-text').childNodes].filter(node => node.nodeType === 3 && node.data.trim()).forEach(node => node.replaceWith(...node.data.split(/(\n\s*\n)/).filter(Boolean).map(text => {
            if (!text.trim()) return document.createTextNode(text);     // the empty line
            return Object.assign(document.createElement('span'), { className: 'typed', textContent: text });
        })));
    }
    const unwrapLines = () => $('message-text').querySelectorAll('.typed').forEach(line => line.replaceWith(...line.childNodes));

    // Is there more of the message below what the pad shows
    function more() {
        const text = $('message-text');
        art.set(text, 'data-more', text.scrollHeight - text.scrollTop > text.clientHeight + 6 ? '' : null);
    }
    // The small line on the copy key is only shown when it says something the page doesn't, such as that copying was blocked
    const quiet = () => art.set($('copy-dates'), 'data-note', /^(RDD |Needs |Check the dates)/.test($('copy-note').textContent) ? 'quiet' : 'shown');

    function follow(id, run) {
        const watcher = new MutationObserver(run);
        watcher.observe($(id), { childList: true, characterData: true, subtree: true });
        art.undo(() => watcher.disconnect());
        run();
    }

    // The slip comes out once for each date: when the first one is there, and with Calculate if it changed since
    function feed(date) {
        // While it comes out it goes on, also when Calculate is pressed or the last digit of the distance changes the date on it
        if (date && slip().getAnimations().some(move => move.playState === 'running')) return;
        // So does the truck, for the same date
        if (date && date === printed && $('trip').classList.contains('go')) return;
        art.set(slip(), 'data-feed', null);
        if (!date || date === printed || !art.moving()) return;
        void slip().offsetWidth;        // starts it again
        // From the next frame on: on a phone the page first measures where the answer is, to scroll to it
        requestAnimationFrame(() => { if (date === printed && document.documentElement.dataset.art === 'machine') art.set(slip(), 'data-feed', ''); });
    }

    // The slip came out and its truck has arrived, or both were stopped by print or by the setting for motion. They don't start again then
    function fed(e) {
        const ours = name => /^(feed|ride)/.test(name);
        if (ours(e.animationName) && !slip().getAnimations({ subtree: true }).some(move => ours(move.animationName) && move.playState === 'running')) art.set(slip(), 'data-feed', null);
    }
    // After a change of the window, the look or the letters
    function measure() {
        fitDate();
        rule(shown);
        more();
    }

    function label() {
        const text = STICKERS[document.documentElement.dataset.sticker] || [];
        words.replaceChildren(...text.filter(Boolean).map((line, i) => Object.assign(document.createElement(i ? 'b' : 'span'), { textContent: line })));
    }

    Art.style('machine', {
        enter(kit) {
            art = kit;
            printed = shown = null;
            const device = document.querySelector('.device');
            PICTURES.forEach(name => art.add(device, 'i', `pic pic-${name}`));
            KEYS.forEach(name => art.add(device, 'i', `down down-${name}`));
            art.add(device, 'i', 'pic-grain');
            const controls = document.querySelector('.controls');       // on a phone the sticker is on the cover of the paper roll, which belongs to these
            art.add(controls, 'i', 'pic pic-sticker');
            words = art.add(controls, 'p', 'sticker');
            ruler = art.add($('trip-line'), 'div', 'ruler', $('trip-line').firstChild);
            art.undo(unwrapLines);
            let before;
            follow('message-text', () => {
                const text = $('message-text');
                if (text.textContent !== before) text.scrollTop = 0;         // another message starts at its first line
                before = text.textContent;
                wrapLines();
                more();
            });
            art.on($('message-text'), 'scroll', more);
            follow('copy-note', quiet);
            ['animationend', 'animationcancel'].forEach(type => art.on(slip(), type, fed));
            art.on(document.fonts, 'loadingdone', measure);     // on a slow line the letters can come after the page is shown
            // A larger window or a denser screen gets the larger pictures, and a phone its own
            kept = document.documentElement.dataset.color;
            const now = () => artStyle('machine').color(Look.options(), Look.now.size);
            art.on(window, 'resize', () => { if (now() !== kept) Look.apply(); else measure(); });
            label();
        },
        date(answer, fresh) {
            const date = answer && Calc.toUS(answer.rdd);
            fitDate();
            rule(answer);
            if (fresh || !answer) feed(answer ? date : null);
            if (fresh || !answer) printed = date;
            shown = answer;
        },
        look() {
            kept = document.documentElement.dataset.color;
            label();
            measure();
        },
        leave() { art = words = ruler = shown = null; }
    });
})();
