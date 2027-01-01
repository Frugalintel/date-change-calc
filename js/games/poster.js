/* VIDEO GAMES, STYLE: MOVIE POSTER
   Puts the pictures of the theater behind the page's own boxes and keys, makes a long date fit the poster, hides the unlit notice from screen readers, and lights
   the case and the notice once when there is an answer. css/games/poster.css has the layout. Loaded and called by js/art.js, which also explains `art`. */
(() => {
    // The pictures, from the back to the front, and the box of the scene each one fills. Every lit one lies over its dark one
    const SCENE = [['left', 'left'], ['right', 'right'], ['up', 'up'], ['down', 'down'], ['leftlit', 'left'], ['rightlit', 'right'], ['uplit', 'up'], ['downlit', 'down'],
        ['theater', 'theater'], ['theaterlit', 'theater'], ['poster', 'poster'], ['posterlit', 'poster'], ['notice', 'notice'], ['noticelit', 'notice']];
    /* Windows under 960 wide: two parts, because notes are taped to the wall between them and push the curb down. The case lies in .order, the curb in .trip.
       `bill` is the poster of a low window; the upright picture has its poster in it */
    const SMALL = { order: [['case', 'case'], ['caselit', 'case'], ['bill', 'bill'], ['billlit', 'bill']], trip: [['curb', 'curb'], ['curblit', 'curb'], ['road', 'road']] };
    const PICTURE = { curb: 'case', curblit: 'caselit' };       // both parts are cut from one picture
    const WIDE = 690, TALL = 160.544, SLIM = .7;        // units: how wide the date can be, and the size of its letters. It gets narrower down to .7, then smaller
    const UP = { WIDE: 312, TALL: 106, SLIM: .8 };      // the same on the upright poster, where the year has a line of its own
    const FIELDS = ['packDate', 'loadDate', 'weight', 'distance'];
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const device = () => document.querySelector('.device');
    const style = () => artStyle('poster');
    const phone = () => root.dataset.color.endsWith('phone');
    const upright = () => root.dataset.color.endsWith('.upright.phone');
    const color = alaska => style().color(Look.options(), Look.now.size, alaska);
    const address = file => `${style().folder}/${file}.webp?v=${VERSION}`;

    let art, olds, worn, kept, fitted, paneled, dimming;


    /* ---------- The date ---------- */

    // On one line, as large as the poster has room for. Not worked out again for the same date
    function fitDate(again) {
        const box = $('delivery-date'), date = box.querySelector('.rdd-date');
        if (date && date.textContent === fitted && !again) return;
        fitted = date?.textContent;
        ['--slim', '--fit'].forEach(name => art.set(box, name, null));
        if (!date) return;
        const pen = document.createElement('canvas').getContext('2d');
        const { WIDE: wide, TALL: tall, SLIM: slim } = upright() ? UP : { WIDE, TALL, SLIM };
        pen.font = `${tall}px ${getComputedStyle(date).fontFamily}`;
        const room = wide / pen.measureText((upright() ? date.firstChild.data.trim() : date.textContent).toUpperCase()).width;
        if (room < 1) art.set(box, '--slim', Math.max(slim, room).toFixed(4));
        if (room < slim) art.set(box, '--fit', (room / slim).toFixed(4));
    }

    /* Where a phone comes to rest after Calculate: with the top of the case at the top of the window if all of the scene has room under it, or else so far down
       that the trip stands right above the bar. Never so far that the weekday is cut */
    function rest() {
        const crt = document.querySelector('.crt'), top = crt.getBoundingClientRect().top, deck = document.querySelector('.deck'), pinned = getComputedStyle(deck).position === 'fixed';
        const day = crt.querySelector('.rdd-weekday'), room = innerHeight - (pinned ? deck.offsetHeight : 0);
        const over = $('trip').getBoundingClientRect().bottom - top - room;
        if (!phone() || !day || over <= 0) return art.set(crt, '--rest', null);
        const words = document.createRange();
        words.selectNodeContents(day);
        art.set(crt, '--rest', `${Math.round(Math.min(over, words.getBoundingClientRect().top - top - 4))}px`);
    }


    /* ---------- The message ---------- */

    // An empty line in the message is a small gap. The words stay the same, only wrapped
    function wrapLines() {
        [...$('message-text').childNodes].filter(node => node.nodeType === 3 && node.data.trim()).forEach(node => node.replaceWith(...node.data.split(/(\n\s*\n)/).filter(Boolean).map(text => {
            if (!text.trim()) return document.createTextNode(text);     // the empty line
            return Object.assign(document.createElement('span'), { className: 'typed', textContent: text });
        })));
    }
    const unwrapLines = () => $('message-text').querySelectorAll('.typed').forEach(words => words.replaceWith(...words.childNodes));

    // A message that is a little too long for the notice has its lines closer together, then somewhat smaller letters. Never under 12px (stylesheet)
    function tighten() {
        const text = $('message-text'), full = () => text.scrollHeight > text.clientHeight + 1;
        const set = (size, lead, gap) => { art.set(text, '--tight', size); art.set(text, '--lead', lead); art.set(text, '--gap', gap); };
        set(null, null, null);
        art.set(text, '--cut', null);
        if (!text.offsetWidth || phone()) return;
        for (const step of [[1, 1.36, .4], [1, 1.3, .35], [1, 1.25, .3], [.95, 1.24, .3], [.91, 1.22, .3], [.91, 1.2, .2], [.91, 1.16, .2], ...Look.now.size > 1 ? [[.86, 1.2, .3], [.82, 1.2, .25], [.79, 1.2, .2], [.75, 1.2, .2], [.7, 1.2, .2]] : []]) {
            if (!full()) return;
            set(...step);
        }
        if (!full()) return;
        set(1, 1.3, .35);         // it scrolls anyway. The place ends with a whole line then
        const box = text.getBoundingClientRect(), end = box.top + text.clientHeight, lines = [...text.querySelectorAll('.typed')].flatMap(words => [...words.getClientRects()].map(line => line.bottom + text.scrollTop)).filter(bottom => bottom < end + 2);
        if (lines.length) art.set(text, '--cut', `${Math.max(0, Math.floor(end - Math.max(...lines)))}px`);
    }
    // Is there more of the message below what is shown
    function more() {
        const text = $('message-text');
        art.set(text, 'data-more', text.scrollHeight - text.scrollTop > text.clientHeight + 3 ? '' : null);
    }
    // While its dates are scratched out, the notice is only there to be looked at. What to enter is said elsewhere
    function hush(quiet) {
        const text = $('message-text');
        if (quiet) text.setAttribute('aria-hidden', 'true'); else text.removeAttribute('aria-hidden');
        text.tabIndex = quiet ? -1 : 0;
    }
    // The small line on the copy key is only shown when it says something the page doesn't, such as that copying was blocked
    const quiet = () => art.set($('copy-dates'), 'data-note', /^(RDD |Needs |Check the dates)/.test($('copy-note').textContent) ? 'quiet' : /^Blocked/.test($('copy-note').textContent) ? 'blocked' : 'shown');

    function follow(id, run) {
        const watcher = new MutationObserver(run);
        watcher.observe($(id), { childList: true, characterData: true, subtree: true });
        art.undo(() => watcher.disconnect());
        run();
    }


    /* ---------- The light ----------
       On .device: data-on from the first answer until everything is cleared, so that the light does not go out and on again while an entry is changed.
       data-wake while it comes on, data-late until the first ride is over, data-dim for a moment after it went out. For another date only the ball and the cup move */

    function serve(answer, fresh) {
        const scene = device(), lit = scene.hasAttribute('data-on');
        if (answer) { art.set(scene, 'data-on', ''); art.set(scene, 'data-dim', null); }
        else if (lit && FIELDS.every(id => !$(id).value.trim())) {
            ['data-on', 'data-wake', 'data-late'].forEach(name => art.set(scene, name, null));
            clearTimeout(dimming);
            if (art.moving()) { art.set(scene, 'data-dim', ''); dimming = setTimeout(() => art?.set(scene, 'data-dim', null), 600); }
        }
        if (answer && fresh && !lit && art.moving()) ['data-wake', 'data-late'].forEach(name => art.set(scene, name, ''));
    }

    /* Alaska and another movie change the scene. Its pictures are fetched when the hand comes near the switch. The pictures from before lie over the new ones
       for a moment, all in one box, and that fades: then no seam shows between them */
    function fetchAlaska() {
        const { needed, others } = style().wears(color($('alaska-toggle').getAttribute('aria-checked') !== 'true'));
        for (const file of Object.values({ ...needed, ...others })) new Image().src = address(file);
    }
    // What Settings, the calendar and the other panels are made of is fetched when the hand, the finger or the keyboard comes to a key that opens one
    function fetchPanels() {
        if (paneled) return;
        paneled = true;
        for (const file of Object.values(style().wears(root.dataset.color).soon)) new Image().src = address(file);
    }
    const scene = name => (name || '').split('.').slice(0, 2).join('.');
    function change() {
        const next = root.dataset.color, before = worn;
        worn = { color: next, pictures: Object.fromEntries([...SCENE, ...Object.values(SMALL).flat()].map(([name]) => [name, root.style.getPropertyValue(`--b-${PICTURE[name] || name}`)])) };
        if (!before || scene(before.color) === scene(next) || !art.moving() || before.color.endsWith('phone') !== phone()) return;
        const lit = device().hasAttribute('data-on');
        olds.forEach(was => art.set(was, 'data-going', null));
        void olds[0].offsetWidth;
        for (const was of olds) {
            [...was.children].forEach(el => art.set(el, '--p', before.pictures[el.dataset.name + (lit ? 'lit' : '')] || 'none'));
            art.set(was, 'data-going', '');
        }
    }

    // After a change of the window, the look or the letters
    function measure() {
        fitDate(true);
        tighten();
        more();
        rest();
    }

    Art.style('poster', {
        enter(kit) {
            art = kit;
            worn = fitted = paneled = null;
            const scene = device(), line = $('trip-line');
            SCENE.forEach(([name, box]) => art.add(scene, 'i', `pic pic-${name} in-${box}${name.endsWith('lit') ? ' lit' : ''}`));
            // The scene from before, for the moment in which it goes: one box, on a phone one for each of its two parts
            const old = (home, names) => {
                const was = art.add(home, 'i', 'was');
                names.forEach(name => art.set(art.add(was, 'i', `pic in-${name}`), 'data-name', name));
                return was;
            };
            olds = [old(scene, ['left', 'right', 'up', 'down', 'theater', 'poster', 'notice'])];
            for (const [home, pictures] of [[document.querySelector('.order'), SMALL.order], [$('trip'), SMALL.trip]]) {
                pictures.forEach(([name, box]) => art.add(home, 'i', `pic pic-${name} in-${box}${name.endsWith('lit') ? ' lit' : ''}`));
                olds.push(old(home, pictures === SMALL.order ? ['case', 'bill'] : ['curb']));
            }
            for (const name of ['shade', 'ball', 'cup']) {
                const box = art.add(line, 'i', `pic kit kit-${name}`);
                art.add(box);
                if (name !== 'shade') art.add(box, 'i', 'still');
            }

            art.undo(() => { unwrapLines(); hush(false); clearTimeout(dimming); });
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
            follow('copy-note', quiet);
            follow('agent-label', () => art.set($('copy-agent'), 'data-note', /^Blocked/.test($('agent-label').textContent) ? 'blocked' : null));

            ['animationend', 'animationcancel'].forEach(type => art.on(scene, type, e => {
                if (e.target.matches('.pic-theaterlit, .pic-caselit')) art.set(scene, 'data-wake', null);
                if (e.animationName.startsWith('ride')) art.set(scene, 'data-late', null);
                if (olds.includes(e.target)) { art.set(e.target, 'data-going', null); [...e.target.children].forEach(el => art.set(el, '--p', null)); }
            }));
            ['pointerenter', 'focus'].forEach(type => art.on($('alaska-toggle'), type, fetchAlaska, { once: true }));
            ['pointerover', 'pointerdown', 'focusin'].forEach(type => art.on(scene, type, event => { if (event.target.closest('#settings-open, #check-open, #edit-wording, .pick')) fetchPanels(); }));
            const alaska = new MutationObserver(() => { if (color() !== kept) Look.apply(); });
            alaska.observe(document.body, { attributes: true, attributeFilter: ['data-alaska'] });
            art.undo(() => alaska.disconnect());

            // Without the small pictures the calendar keys get the drawing of the plain page, and the switch is a plain one
            Object.assign(new Image(), { onerror: () => art?.set(scene, 'data-nocal', ''), src: address('ui/cal') });

            art.on(document.fonts, 'loadingdone', measure);     // on a slow line the letters can come after the page is shown
            // A larger window or a denser screen gets the larger pictures
            kept = root.dataset.color;
            art.on(window, 'resize', () => { if (color() !== kept) Look.apply(); else measure(); });
            change();
        },
        date(answer, fresh) {
            hush(!answer);
            fitDate();
            const sum = $('trip-days').textContent.length;
            art.set($('trip'), 'data-sum', upright() ? sum > 36 ? 'long' : sum > 8 ? '' : null : sum > 30 ? phone() ? 'long' : '' : phone() && sum > 22 ? '' : null);       // a long sum stands in two lines. On a phone there is only room for "18 days" between the stops
            serve(answer, fresh);
            rest();
        },
        look() {
            kept = root.dataset.color;
            if (!art.moving()) ['data-wake', 'data-late', 'data-dim'].forEach(name => art.set(device(), name, null));
            change();
            measure();
        },
        leave() { art = olds = worn = fitted = paneled = null; }
    });
})();
