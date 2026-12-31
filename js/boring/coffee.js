/* BORING, STYLE 4: THE COFFEE MAKER
   Puts the pictures behind the page's own boxes and keys, draws the dark segments and the cursor on the screen and the line of the trip,
   and lets the machine work: Calculate stays down with its lamp on while the panel lights up, the cup fills and the truck drives.
   css/boring/coffee.css has the places. Loaded and called by js/art.js, which also explains `art`. */
(() => {
    // The scene and what lies on it. The order is in the stylesheet
    const PICTURES = ['left', 'right', 'up', 'down', 'base', 'counter', 'screen', 'lit', 'card', 'rack', 'wires', 'red', 'grain', 'glass'];
    // Keys that are held down, and copy keys without an answer. The ones at rest are in the picture of the machine
    const HELD = ['check', 'settings', 'cal1', 'cal2', 'calc', 'clear', 'copy', 'reply', 'edit', 'ak'], DIM = ['copy', 'reply'];
    const PODS = ['simple', 'osnp', 'osp', 'isp', 'isnp', 'dpsr'];
    const WIDE = 720, DATE = 720.5;       // units on the panel: how long the line of the trip is, how wide the date can be
    // The same, up and down: the middle of the date, how far the weekday hangs down with a little air, and where the row under the date begins, also with air
    const MIDDLE = 148, HANGS = 98, ROW = 225;
    const LINE = 219;                     // units on the screen: from the first sign to the end of the line, without the gap before the block
    const FIELDS = ['packDate', 'loadDate', 'weight', 'distance'];
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const phone = () => root.dataset.color.endsWith('phone');       // windows under 960 wide have a layout of their own
    const days = (from, to) => Math.round((to - from) / 864e5);

    let art, line, ruler, pen, kept, poured, typed, shown, fitted, drawn, screens, rack, cup, watch;

    const device = () => document.querySelector('.device');
    // How many pixels one unit of the picture has
    const unit = () => parseFloat(getComputedStyle(document.querySelector('.order')).getPropertyValue('--k')) || 1;


    /* ---------- The screen ---------- */

    /* The segments that are not lit, behind what is typed: 88/88/8888, or 88888 for the weight. Whoever types 7/1 sees 8/88/8888 */
    function segments(id, value) {
        if (!/^[\d/,.]*$/.test(value)) return '';
        const lit = value.replace(/\d/g, '8');
        if (!id.endsWith('Date')) return lit.length === value.replace(/\D/g, '').length ? lit.padEnd(id === 'weight' ? 5 : 4, '8') : lit;
        const parts = lit.split('/');
        if (parts.length > 3 || parts.some((part, i) => part.length > [2, 2, 4][i])) return lit;
        return [2, 2, 4].map((most, i) => i < parts.length - 1 ? parts[i] : (parts[i] || '').padEnd(most, '8')).join('/');
    }

    /* The cursor is a block, as on a machine like this: after the last sign, or paler over the one it stands before. The browser's own
       cursor is there as long as this one is not (data-block): while something is selected, or when the text is longer than its line. With larger
       letters a full date leaves less room behind it than the block is wide: then it is slimmer (--room) */
    function cursor() {
        for (const id of FIELDS) {
            const input = $(id), { well, block } = screens[id], at = input.selectionStart;
            const on = document.activeElement === input && at === input.selectionEnd && input.scrollLeft === 0 && !phone();
            if (on) {
                const { fontSize, fontWeight, fontFamily } = getComputedStyle(input);
                pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
                const place = pen.measureText(input.value.slice(0, at)).width;
                if (place < input.clientWidth) {
                    art.set(block, '--at', `${place.toFixed(1)}px`);
                    art.set(block, '--room', at < input.value.length ? null : `${Math.max(3, LINE * unit() - place).toFixed(1)}px`);
                    art.set(well, 'data-block', at < input.value.length ? 'over' : 'after');
                    continue;
                }
            }
            if (well.hasAttribute('data-block')) art.set(well, 'data-block', null);
        }
    }

    // What is typed changed, or was set by the page
    function screen() {
        for (const id of FIELDS) {
            const { value } = $(id), dark = segments(id, value);
            if (screens[id].dark.textContent !== dark) screens[id].dark.textContent = dark;
            if (screens[id].value !== value) long($(id));
        }
        cursor();
    }

    /* A date typed in words, such as "September 30, 2027", or a very long number is wider than its line: smaller letters (data-long).
       js/app.js writes a short date when the box is left */
    function long(input) {
        const field = input.closest('.field');
        screens[input.id].value = input.value;
        art.set(field, 'data-long', null);
        if (input.value.length < 9) return;
        const { fontFamily, fontSize, fontWeight } = getComputedStyle(input);
        Object.assign(ruler.style, { fontFamily, fontSize, fontWeight });
        ruler.textContent = input.value;
        if (ruler.offsetWidth > input.clientWidth) art.set(field, 'data-long', '');
    }


    /* On a phone the rack with the pods is in the bar at the foot of the window (#types), because there the page grows with its words.
       On a desk all of it lies in .device */
    const place = () => phone() ? $('types').prepend(...rack) : device().append(...rack);


    /* ---------- The panel ---------- */

    /* The date is as large as it can be on one line. Not worked out again for the same date: that is what a person who presses Calculate
       many times on a slow computer would wait for */
    function fitDate(again) {
        const box = $('delivery-date'), date = box.querySelector('.rdd-date');
        const same = date && [date.textContent, unit(), ...phone() ? [getComputedStyle(box).fontSize, box.clientWidth] : []].join();
        if (same && same === fitted && !again) return;
        fitted = same;
        art.set(box, '--fit', null);
        if (!date) return;
        if (phone()) return stackDate(date);
        art.set(box, '--sink', null);
        const wide = date.offsetWidth / unit(), deep = /[Jgpy]/.test(date.textContent);
        const set = fit => { if (fit < 1) art.set(box, '--fit', fit.toFixed(4)); return fit; };
        // A J or y that hangs down keeps clear of the row under the date
        const fit = set(Math.min(1, DATE / wide, deep ? (ROW - MIDDLE) / 87 : 1));
        // The l of July would stand in the y of Friday: smaller, and as low as the row under it allows
        if (!meets(date, 3 * unit())) return;
        const both = set(Math.min(fit, (ROW - HANGS) / (68 + 87)));
        art.set(box, '--sink', Math.max(0, HANGS - MIDDLE + 68 * both).toFixed(1));
    }

    // Is there a tall letter or a figure of the date right under the end of the weekday, "y,"? They are those above the height of an a
    function meets(date, air) {
        const range = document.createRange(), day = document.querySelector('.rdd-weekday').firstChild;
        range.setStart(day, day.length - 2);
        range.setEnd(day, day.length);
        const tail = range.getBoundingClientRect(), text = date.firstChild;
        return [...text.data].some((sign, i) => {
            if (!/[A-Zbdfhikl\d]/.test(sign)) return false;
            range.setStart(text, i);
            range.setEnd(text, i + 1);
            const { left, right } = range.getBoundingClientRect();
            return left < tail.right + air && right > tail.left - air;
        });
    }

    /* On a phone the date takes two lines, or one where that is larger. The stylesheet says how large it can be (--most) and breaks it where it
       is full, so here is only how wide the longer line is: "August 2," over "2027", or "September" over "30, 2026" where the day would make
       the first line too long. In a small window on its side (--lines: 1) it is always one line */
    function stackDate(date) {
        const room = $('delivery-date').clientWidth, range = document.createRange(), [text, year] = [date.firstChild, date.lastChild.firstChild], gap = text.data.indexOf(' ');
        const width = (from, start, to, end) => { range.setStart(from, start); range.setEnd(to, end); return range.getBoundingClientRect().width; };
        date.style.whiteSpace = 'nowrap';
        const low = getComputedStyle(date).getPropertyValue('--lines') === '1';
        const whole = width(text, 0, year, year.length), month = width(text, 0, text, gap), rest = width(text, gap + 1, year, year.length), first = width(text, 0, text, text.length);
        date.style.whiteSpace = '';
        if (!whole) return;
        const large = parseFloat(getComputedStyle(date).fontSize), fit = wide => (room - 2) / (wide + large * .02);
        // The day stays with its month, and one line is good, even if that is a little smaller
        const apart = Math.min(1, fit(Math.max(month, rest))), day = Math.min(1, fit(first)), stacked = day > .7 * apart ? day : apart, one = Math.min(low ? 1 : 1.8, fit(whole));
        art.set($('delivery-date'), '--fit', (low || one > .92 * stacked ? one : stacked).toFixed(4));
    }

    /* The line of the trip: dashes from the pack date to the pickup, then a thick line to the RDD. The first part is never shorter than the
       words under it. Packed on the day of the pickup there is no length to draw, only the words */
    function rule(answer, again) {
        if (!answer) return;
        const before = answer.pack ? days(answer.pack, answer.load) : 0, after = days(answer.load, answer.rdd);
        const [words, load, rdd] = ['pack', 'load', 'rdd'].map(name => document.querySelector(`.trip-stop.trip-${name}`).offsetWidth / unit()), wide = phone() ? $('trip-line').clientWidth : WIDE;
        const first = answer.pack ? Math.min(phone() ? Math.max(words + 6, wide - load - rdd - 12) : .24 * wide, Math.max(.164 * wide, wide * before / (before + after), words + 14)) : 0;
        const same = [before > 0, wide, first, ...phone() ? [load, rdd, $('trip-days').textContent] : []].join();
        if (same === drawn && !again) return;
        drawn = same;
        const ends = [...before > 0 ? [1.5] : [], first + 1.5, wide - 1.5].map(at => `M${at.toFixed(1)} 0v9`).join('');
        line.innerHTML = `<svg viewBox="0 0 ${wide} 9" fill="none" stroke="currentColor">${before > 0 ? `<path stroke-width="2.5" stroke-dasharray="6 5" d="M3 4.5H${(first - 6).toFixed(1)}"/>` : ''}<path stroke-width="5" d="M${first.toFixed(1)} 4.5H${wide}"/><path stroke-width="3" d="${ends}"/></svg>`;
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


    /* ---------- The card ---------- */

    // An empty line in the message is a small gap on the card. The words stay the same, only wrapped
    function wrapLines() {
        [...$('message-text').childNodes].filter(node => node.nodeType === 3 && node.data.trim()).forEach(node => node.replaceWith(...node.data.split(/(\n\s*\n)/).filter(Boolean).map(text => {
            if (!text.trim()) return document.createTextNode(text);     // the empty line
            return Object.assign(document.createElement('span'), { className: 'typed', textContent: text });
        })));
    }
    const unwrapLines = () => $('message-text').querySelectorAll('.typed').forEach(words => words.replaceWith(...words.childNodes));

    // A message that is a little too long for the card has its lines closer together, then somewhat smaller letters. Never under 12px (stylesheet)
    function tighten() {
        const text = $('message-text'), full = () => text.scrollHeight > text.clientHeight + 1;
        const set = (size, lead, gap) => { art.set(text, '--tight', size); art.set(text, '--lead', lead); art.set(text, '--gap', gap); };
        set(null, null, null);
        if (phone() || !text.offsetWidth) return;
        for (const step of [[1, 1.26, .48], [1, 1.21, .4], [.95, 1.21, .4], [.9, 1.21, .4], [.86, 1.21, .4], [.82, 1.17, .3]]) {
            if (!full()) return;
            set(...step);
        }
        if (full()) set(null, null, null);         // it scrolls anyway
    }
    // Is there more of the message below what the card shows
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


    /* ---------- The label over the cup ---------- */

    /* A warning is printed on it as large as it fits. Two or more long ones, or one with a button, need the larger label that hangs in front
       of it (data-many) */
    function label() {
        const notes = $('notes'), size = parseFloat(root.dataset.size) || 1;
        art.set(notes, '--size', null);
        art.set(notes, 'data-many', null);
        const lines = notes.querySelectorAll('li:not(.rdd-moved)');
        if (phone() || !lines.length) return;
        if (!notes.querySelector('.glass-button')) for (const letters of [18, 16.6, 15.2, 14]) {
            art.set(notes, '--size', letters * size);
            if (lines[lines.length - 1].getBoundingClientRect().bottom - lines[0].getBoundingClientRect().top <= notes.clientHeight + .5) return;
        }
        art.set(notes, '--size', null);
        art.set(notes, 'data-many', '');
    }


    /* ---------- The machine works ----------
       On .device: data-on from the first answer until everything is cleared, so that the panel does not go dark and light again while a date is
       changed. data-pour while the cup fills (data-wait: on a phone the cup is further down, and fills when it comes into sight), data-wake while the panel lights up, data-brew while Calculate stays down */

    function serve(answer, fresh) {
        const date = answer && Calc.toUS(answer.rdd), machine = device(), was = machine.hasAttribute('data-on');
        if (answer) art.set(machine, 'data-on', '');
        else if (FIELDS.every(id => !$(id).value.trim())) ['data-on', 'data-pour', 'data-wake', 'data-wait'].forEach(name => art.set(machine, name, null));
        typed = date;
        if (!machine.hasAttribute('data-on')) poured = null;
        // Once for each date: Calculate after the last digit does not fill a full cup again. A date that came without a pour has it when Calculate
        // is pressed. A cup that is filling is not stopped by another press, or by the last digit of the distance
        if (!answer || !fresh || date === poured) return;
        poured = date;
        if (!art.moving() || machine.hasAttribute('data-pour')) return;
        if (!was) art.set(machine, 'data-wake', '');
        if (phone()) wait(); else art.set(machine, 'data-pour', '');
    }
    function wait() {
        art.set(device(), 'data-wait', '');
        watch.disconnect();             // so that it also tells of a cup that is in sight already
        watch.observe(cup);
    }
    function sight([seen]) {
        if (!seen.isIntersecting || !device().hasAttribute('data-wait')) return;
        art.set(device(), 'data-wait', null);
        if (art.moving()) art.set(device(), 'data-pour', '');
        watch.disconnect();
    }
    function served(e) {
        // Someone who types 900 has the date for 9 miles first. The cup that began then is the one for the date they ended with
        if (e.animationName === 'pour-coffee') { art.set(device(), 'data-pour', null); poured = typed || poured; }
        if (e.animationName === 'wake-coffee') art.set(device(), 'data-wake', null);
    }
    // Calculate was pressed, or Enter in a box, and js/app.js has answered: the key stays down until the truck is there
    function brew() {
        if ($('trip').classList.contains('go')) art.set(device(), 'data-brew', '');
    }

    // Which of these pictures are still on their way on a slow line: until then keys, pods and card have plain colors (data-late in
    // css/boring/coffee.css). js/art.js sets a picture that is late to "none"
    function late() {
        const names = ['base', 'pods', 'card'].filter(name => root.style.getPropertyValue(`--b-${name}`) === 'none').join(' ') || null;
        if (root.getAttribute('data-late') !== names) art.set(root, 'data-late', names);
    }

    // After a change of the window, the look or the letters
    function measure() {
        fitDate(true);
        rule(shown, true);
        tighten();
        more();
        label();
        FIELDS.forEach(id => long($(id)));
        cursor();
    }

    Art.style('coffee', {
        enter(kit) {
            art = kit;
            poured = typed = shown = fitted = drawn = null;
            const machine = device();
            PICTURES.forEach(name => art.add(machine, 'i', `pic pic-${name}`));
            ['off', 'on'].forEach(name => art.add(machine, 'i', `cell lamps-cell light-${name}`));
            HELD.forEach(name => art.add(machine, 'i', `cell keys-cell held-${name}`));
            DIM.forEach(name => art.add(machine, 'i', `cell keys-cell dim-${name}`));
            art.add(machine, 'i', 'cell cup-cell cup-empty');
            ['full', 'stream'].forEach(name => art.add(machine, 'i', `cell cup-cell cup-${name}`));
            // The coffee that comes up, and for one cup what is seen of it through the lid
            ['rise', 'rise2'].forEach(name => art.add(art.add(machine, 'i', `pour pour-${name}`), 'i', `cell cup-cell cup-${name}`));
            art.add(machine, 'i', 'cell cup-cell cup-front');       // the rim of the glass mug, over the coffee
            PODS.forEach(name => ['up', 'down'].forEach(way => art.add(machine, 'i', `cell pods-cell ${way}-${name}`)));
            art.add(machine, 'span', 'caution').textContent = 'Caution: hot';
            rack = [...machine.querySelectorAll('.pic-rack, .pods-cell, .pic-wires')];
            cup = machine.querySelector('.cup-full');
            watch = new IntersectionObserver(sight, { threshold: .7 });
            art.undo(() => watch.disconnect());
            place();

            screens = Object.fromEntries(FIELDS.map(id => {
                const well = $(id).closest('.well');
                return [id, { well, dark: art.add(well, 'span', 'dark', well.firstChild), block: art.add(well, 'i', 'block', well.firstChild) }];
            }));
            pen = document.createElement('canvas').getContext('2d');
            pen.fontKerning = 'none';
            ruler = art.add(machine, 'span', 'ruler');
            FIELDS.forEach(id => ['input', 'focus', 'blur'].forEach(type => art.on($(id), type, () => { long($(id)); screen(); })));
            art.on(document, 'selectionchange', cursor);
            // Clear, a link and the calendar set a box without an event. The answer is drawn after each of them
            line = art.add($('trip-line'), 'div', 'line', $('trip-line').firstChild);

            art.undo(unwrapLines);
            let before;
            follow('message-text', () => {
                const text = $('message-text');
                if (text.textContent !== before) text.scrollTop = 0;         // another message starts at its first line
                before = text.textContent;
                wrapLines();
                tighten();
                more();
            });
            art.on($('message-text'), 'scroll', more);
            follow('notes', label);
            follow('copy-note', quiet);
            follow('agent-label', () => art.set($('copy-agent'), 'data-long', $('agent-label').textContent.length > 19 ? '' : null));        // "Blocked. Press Ctrl+C"
            follow('check-open-label', () => art.set($('check-open'), 'data-long', $('check-open-label').textContent.length > 11 ? '' : null));        // "Back to results"

            ['animationend', 'animationcancel'].forEach(type => art.on(machine, type, served));
            // js/app.js listens to these before this does, so the answer is there by now
            art.on($('calculate'), 'click', brew);
            art.on(document, 'keydown', e => { if (e.key === 'Enter' && !e.repeat && e.defaultPrevented) brew(); });
            const trip = new MutationObserver(() => { if (!$('trip').classList.contains('go')) art.set(machine, 'data-brew', null); });
            trip.observe($('trip'), { attributes: true, attributeFilter: ['class'] });
            art.undo(() => trip.disconnect());

            const pictures = new MutationObserver(late);
            pictures.observe(root, { attributes: true, attributeFilter: ['style'] });
            art.undo(() => pictures.disconnect());
            late();
            art.on(document.fonts, 'loadingdone', measure);     // on a slow line the letters can come after the page is shown
            // A larger window or a denser screen gets the larger pictures
            kept = root.dataset.color;
            const now = () => artStyle('coffee').color(Look.options(), Look.now.size);
            art.on(window, 'resize', () => { if (now() !== kept) Look.apply(); else measure(); });
        },
        date(answer, fresh) {
            screen();
            fitDate();
            rule(answer);
            serve(answer, fresh);
            shown = answer;
        },
        look() {
            kept = root.dataset.color;
            place();
            if (!art.moving() || !phone()) art.set(device(), 'data-wait', null);
            if (!art.moving()) ['data-pour', 'data-wake', 'data-brew'].forEach(name => art.set(device(), name, null));
            measure();
        },
        leave() { art = line = ruler = pen = typed = shown = screens = rack = cup = watch = null; }
    });
})();
