/* BORING, STYLE 2: THE CARDBOARD BOX
   Puts the pictures behind the page's own boxes and keys, prints the date and the line of the trip, and puts the label and the slip on.
   css/boring/box.css has the places. Loaded and called by js/art.js, which also explains `art`. */
(() => {
    // The room and the box, back to front. The parts are the box again, cut for the stacked layout of narrow windows
    const PICTURES = ['wall', 'floor', 'box', 'tape', 'name', 'grain'];
    const PARTS = ['main', 'side', 'flap', 'top', 'top-side', 'top-flap'];
    // The torn pieces standing out of the box. The box itself has them pushed in, so the stylesheet hides a piece while it is pressed
    const PIECES = ['check', 'settings', 'pack', 'pickup', 'switch', 'calc', 'clear', 'simple', 'osnp', 'osp', 'isp', 'isnp', 'dpsr', 'copy', 'reply', 'edit'];
    const WIDE = 694, DATE = 695;       // units on the label: how long the line of the trip is, how wide the date can be
    const BARS = 'M0 0h3v52h-3zM6 0h1.5v52h-1.5zM9 0h3v52h-3zM16.5 0h3v52h-3zM24 0h3v52h-3zM30 0h4.5v52h-4.5zM36 0h1.5v52h-1.5zM39 0h3v52h-3zM43.5 0h1.5v52h-1.5zM48 0h1.5v52h-1.5zM52.5 0h4.5v52h-4.5zM61.5 0h1.5v52h-1.5zM64.5 0h4.5v52h-4.5zM70.5 0h3v52h-3zM76.5 0h1.5v52h-1.5zM79.5 0h3v52h-3zM85.5 0h1.5v52h-1.5zM91.5 0h1.5v52h-1.5zM94.5 0h1.5v52h-1.5zM97.5 0h1.5v52h-1.5zM100.5 0h3v52h-3zM106.5 0h1.5v52h-1.5zM112.5 0h1.5v52h-1.5zM118.5 0h4.5v52h-4.5zM124.5 0h3v52h-3zM129 0h3v52h-3zM135 0h1.5v52h-1.5zM138 0h1.5v52h-1.5zM142.5 0h1.5v52h-1.5zM147 0h3v52h-3zM151.5 0h1.5v52h-1.5zM154.5 0h1.5v52h-1.5zM157.5 0h3v52h-3zM163.5 0h3v52h-3zM171 0h3v52h-3zM178.5 0h1.5v52h-1.5zM181.5 0h3v52h-3zM187.5 0h1.5v52h-1.5zM190.5 0h1.5v52h-1.5zM193.5 0h1.5v52h-1.5zM196.5 0h3v52h-3zM201 0h4.5v52h-4.5z';
    const phone = () => document.documentElement.dataset.color.endsWith('phone');       // the same windows as in part 7 of css/boring/box.css, where a unit is a pixel
    const $ = id => document.getElementById(id);
    const days = (from, to) => Math.round((to - from) / 864e5);

    let art, line, ruler, kept, printed, shown;

    const label = () => document.querySelector('.order');
    // How many pixels one unit of the picture has
    const unit = () => parseFloat(getComputedStyle(label()).getPropertyValue('--k')) || 1;

    // The label is a little larger while it comes down on the box, and so are the widths measured on it
    const scale = () => { const { a, b } = new DOMMatrix(getComputedStyle(label()).transform); return Math.hypot(a, b) || 1; };

    /* The date fills the label. A long one is smaller, and always on one line */
    function fitDate() {
        const date = $('delivery-date').querySelector('.rdd-date');
        art.set(label(), '--fit', 1);
        if (phone()) return date && stackDate(date);
        const wide = date ? date.offsetWidth / unit() - 8 : 0;      // 8 of it is room for the ink at the end
        if (wide > 0) art.set(label(), '--fit', Math.min(1, DATE / wide).toFixed(4));
    }

    /* On a phone the date takes two lines, or one where that is larger. The stylesheet says how large it can be (--most) and breaks it
       where it is full, so here is only how wide the longer line is: "August 2," over "2027", or "September" over "30, 2026" where the
       day would make the first line too long. On a phone on its side it is always one line. The bars take what is left beside the last line */
    function stackDate(date) {
        const large = scale(), room = $('delivery-date').clientWidth, range = document.createRange(), [text, year] = [date.firstChild, date.lastChild.firstChild], gap = text.data.indexOf(' ');
        const width = (from, start, to, end) => { range.setStart(from, start); range.setEnd(to, end); return range.getBoundingClientRect().width / large; };
        date.style.whiteSpace = 'nowrap';
        art.set(date, '--spread', null);
        const most = parseFloat(getComputedStyle(date).fontSize), low = getComputedStyle(date).getPropertyValue('--lines') === '1';
        const whole = width(text, 0, year, year.length), month = width(text, 0, text, gap), rest = width(text, gap + 1, year, year.length);
        const first = width(text, 0, text, text.length), last = width(year, 1, year, year.length);
        date.style.whiteSpace = '';
        range.selectNodeContents(document.querySelector('.hero h2'));
        const title = range.getBoundingClientRect().width / large;
        if (!whole) return;
        const fit = wide => (room - 2) / (wide + most * .05);       // .05 is room for the ink
        // The day stays with its month, and one line is good, even if that is a little smaller
        const apart = Math.min(1, fit(Math.max(month, rest))), day = Math.min(1, fit(first)), stacked = day > .74 * apart ? day : apart, one = Math.min(low ? 1 : 1.8, fit(whole));
        const single = low || one > .92 * stacked, size = single ? one : stacked;
        art.set(label(), '--fit', size.toFixed(4));
        // On its side a phone is too low for larger letters, so wider ones fill the label
        const wide = low ? fit(whole) / size : 1;
        if (wide > 1.02) {
            art.set(date, '--spread', `${Math.min(72, 62 * (1 + (wide - 1) * .9)).toFixed(1)}%`);
            if (width(text, 0, year, year.length) > room - 4) art.set(date, '--spread', null);
        }
        const free = room - (low ? title : single ? room : (stacked === day ? last : rest) * size) - 22;
        art.set(label(), 'data-bars', free > 64 ? '' : null);
        art.set(label(), '--bars', Math.min(free, 208, low ? 208 : room * .36).toFixed(1));
        art.set(label(), '--bars-high', Math.min(52, most * size * .53).toFixed(1));        // not up to the comma over them
    }

    /* The line of the trip: dashes from the pack date to the pickup, then a thick line to the RDD.
       The first part is never shorter than the words under it, so a pack date the day before still has room.
       Packed on the day of the pickup there is no length to draw, only the words */
    function rule(answer) {
        if (!answer) return;
        const before = answer.pack ? days(answer.pack, answer.load) : 0, after = days(answer.load, answer.rdd);
        const words = document.querySelector('.trip-stop.trip-pack').offsetWidth / unit(), wide = phone() ? $('trip-line').clientWidth : WIDE;
        const first = answer.pack ? Math.min(300 / WIDE * wide, Math.max(118 / WIDE * wide, wide * before / (before + after), words + 14)) : 0;
        const ticks = [...before > 0 ? [1.5] : [], first + 1.5, wide - 1.5].map(at => `M${at.toFixed(1)} 2.5v9`).join('');
        line.innerHTML = `<svg viewBox="0 0 ${wide} 12" fill="none" stroke="currentColor">${before > 0 ? `<path stroke-width="2.5" stroke-dasharray="6 5" d="M3 5H${(first - 6).toFixed(1)}"/>` : ''}<linearGradient id="box-rule" x2="0" y2="1">${[[0, 0], [.17, 1], [.83, 1], [1, 0]].map(([at, ink]) => `<stop offset="${at}" stop-color="currentColor" stop-opacity="${ink}"/>`).join('')}</linearGradient><path fill="url(#box-rule)" stroke="none" d="M${first.toFixed(1)} 2H${wide}v6H${first.toFixed(1)}z"/><path stroke-width="3" d="${ticks}"/></svg>`;
        art.set($('trip-line'), '--first', first.toFixed(1));
        if (phone()) between(first, wide);
    }

    // On a phone the length of the trip stands over the line, left of the truck, where there is room, and else under the dates
    function between(first, wide) {
        const length = $('trip-days'), range = document.createRange(), end = wide - document.querySelector('.trip-vehicle').offsetWidth - 6;
        art.set(length, 'data-between', '');        // on one line, to see how long that is
        range.selectNodeContents(length);
        const long = range.getBoundingClientRect().width / scale(), fits = long + 12 <= end - first;
        art.set(length, 'data-between', fits ? '' : null);
        art.set(length, '--between', fits ? ((first + end) / 2).toFixed(1) : null);
    }

    // An empty line in the message is a small gap on the slip. The words stay the same, only wrapped
    function wrapLines() {
        [...$('message-text').childNodes].filter(node => node.nodeType === 3 && node.data.trim()).forEach(node => node.replaceWith(...node.data.split(/(\n\s*\n)/).filter(Boolean).map(text => {
            if (!text.trim()) return document.createTextNode(text);     // the empty line
            return Object.assign(document.createElement('span'), { className: 'typed', textContent: text });
        })));
    }
    const unwrapLines = () => $('message-text').querySelectorAll('.typed').forEach(words => words.replaceWith(...words.childNodes));

    // Is there more of the message below what the slip shows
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

    /* A date typed in words, such as "September 30, 2027", or a very long number runs into the weekday or the unit that is printed on the same
       sticker. js/app.js writes a short date when the box is left. Until then the stylesheet moves that word (data-long) */
    function long(input) {
        const field = input.closest('.field'), beside = field.querySelector('.day, .unit');
        art.set(field, 'data-long', null);
        if (input.value.length < 7 || !beside.textContent.trim()) return;
        const { fontFamily, fontSize, fontWeight, fontStretch, fontVariantNumeric, paddingLeft } = getComputedStyle(input);
        Object.assign(ruler.style, { fontFamily, fontSize, fontWeight, fontStretch, fontVariantNumeric });
        ruler.textContent = input.value;
        const words = document.createRange();
        words.selectNodeContents(beside);
        if (input.getBoundingClientRect().left + parseFloat(paddingLeft) + ruler.offsetWidth + 6 > words.getBoundingClientRect().left) art.set(field, 'data-long', '');
    }

    // The label and the slip go on once for each date: when the first one is there, and with Calculate if it changed since
    function stick(date) {
        // While they go on they are not stopped, also when Calculate is pressed or the last digit of the distance changes the date on it
        if (date && label().getAnimations().some(move => move.playState === 'running')) return;
        // Nor is the truck, for the same date
        if (date && date === printed && $('trip').classList.contains('go')) return;
        const both = [label(), $('message-text')];
        both.forEach(el => art.set(el, 'data-stick', null));
        if (!date || date === printed || !art.moving()) return;
        void label().offsetWidth;       // starts them again
        const start = () => both.forEach(el => art.set(el, 'data-stick', ''));
        // On a phone from the next frame on, because the page first measures where the answer is, to scroll to it
        if (phone()) requestAnimationFrame(() => { if (date === printed && document.documentElement.dataset.art === 'box') start(); });
        else start();
    }

    // The label is on and its truck has arrived, or both were stopped by print or by the setting for motion. They don't start again then
    function stuck(e) {
        const ours = name => /^(stick|ride)/.test(name);
        if (ours(e.animationName) && !label().getAnimations({ subtree: true }).some(move => ours(move.animationName) && move.playState === 'running')) [label(), $('message-text')].forEach(el => art.set(el, 'data-stick', null));
    }
    // After a change of the window, the look or the letters
    function measure() {
        fitDate();
        rule(shown);
        more();
        document.querySelectorAll('.well input').forEach(long);
    }

    // What is printed on the box and on the label besides the page's words
    function prints(device) {
        const ring = art.add(device, 'div', 'ring');
        ring.innerHTML = '<svg viewBox="-61 -61 122 122" fill="currentColor"><path id="box-arc" d="M0 45.6A45.6 45.6 0 1 1 .1 45.6" fill="none"/><text text-anchor="middle"><textPath href="#box-arc" startOffset="50%"></textPath></text><text class="ring-number" y="5" text-anchor="middle">32 ECT</text></svg>';
        ring.querySelector('textPath').textContent = document.querySelector('.maker').textContent;
        const bars = art.add(label(), 'div', 'bars');
        bars.innerHTML = `<svg width="0" height="0">${[['', 208], ['-short', 132]].map(([name, wide]) => `<clipPath id="box-bars${name}" clipPathUnits="objectBoundingBox"><path transform="scale(${1 / wide} ${1 / 52})" d="${BARS}"/></clipPath>`).join('')}</svg><i></i>`;
    }

    Art.style('box', {
        enter(kit) {
            art = kit;
            printed = shown = null;
            const device = document.querySelector('.device');
            PICTURES.forEach(name => art.add(device, 'i', `pic pic-${name}`));
            PARTS.forEach(name => art.add(device, 'i', `part part-${name}`));
            PIECES.forEach(name => art.add(device, 'i', `up up-${name}`));
            art.add(device, 'i', 'tag');
            prints(device);
            line = art.add($('trip-line'), 'div', 'line', $('trip-line').firstChild);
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
            ruler = art.add(device, 'span', 'ruler');
            document.querySelectorAll('.well input').forEach(input => {
                art.on(input, 'input', () => long(input));
                art.on(input, 'blur', () => long(input));
                const day = $(`${input.id}-day`);
                if (day) follow(day.id, () => long(input));
            });
            // A phone on its side: the six types and Copy are as high as the slip beside them
            art.watch($('message-text'), () => art.set(document.querySelector('.deck'), '--beside', phone() ? $('copy-agent').getBoundingClientRect().bottom - $('message-text').getBoundingClientRect().top | 0 : null));
            ['animationend', 'animationcancel'].forEach(type => art.on(label(), type, stuck));
            art.on(document.fonts, 'loadingdone', measure);     // on a slow line the letters can come after the page is shown
            // A larger window or a denser screen gets the larger pictures, and a phone its own
            kept = document.documentElement.dataset.color;
            const now = () => artStyle('box').color(Look.options(), Look.now.size);
            art.on(window, 'resize', () => { if (now() !== kept) Look.apply(); else measure(); });
        },
        date(answer, fresh) {
            const date = answer && Calc.toUS(answer.rdd);
            fitDate();
            rule(answer);
            if (fresh || !answer) stick(answer ? date : null);
            if (fresh || !answer) printed = date;
            shown = answer;
        },
        look() {
            kept = document.documentElement.dataset.color;
            measure();
        },
        leave() { art = line = ruler = shown = null; }
    });
})();
