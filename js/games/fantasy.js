/* VIDEO GAMES, STYLE: DARK FANTASY
   Puts the pictures behind the page's own boxes and keys, lays the date on the banner of the gate, keeps it on one line, and lets the fire burn or the
   gate open once when there is an answer. css/games/fantasy.css has what both places share, css/games/fantasy one file for each. Loaded and called by js/art.js, which also explains `art`.
   Both places, the campfire and the gate, are here. Settings changes one into the other while this style stays on: then look() runs. */
(() => {
    // The pictures of each place. Their order is in the stylesheets. A picture named twice is one that both places have
    const SCENE = {
        both: ['base', 'left', 'right', 'down', 'knight', 'fall'],
        campfire: ['night', 'cloth', 'light', 'flame', 'sheet'],
        gate: ['up', 'roll', 'glow', 'gate', 'leafleft', 'leafright', 'knightlit', 'ground', 'groundright', 'rows', 'line']
    };
    const DATE = { campfire: 880, gate: 971 };          // units: how wide the date can be
    // Units: the corners of the cloth at the gate on which a box of 1000 x 290 with the words is laid, from the top left one around
    const CLOTH = [[590.57, 162.89], [1296.93, 122.8], [1296.93, 335.38], [590.57, 352.38]];
    const CLOTH_UP = [[57.11, 181.33], [359.2, 161.88], [359.2, 358.9], [57.11, 366.28]];     // the same in the upright picture, for a box of 900 x 580
    const FIELDS = ['packDate', 'loadDate', 'weight', 'distance'];
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const place = () => root.dataset.place;
    const phone = () => root.dataset.color.endsWith('phone');       // windows under 960 wide have a layout of their own
    const device = () => document.querySelector('.device');
    // How many pixels one unit of the picture has
    const unit = () => parseFloat(getComputedStyle(document.querySelector('.order')).getPropertyValue('--k')) || 1;

    let art, was, worn, kept, fitted, layers, paneled;

    // The pictures of the scene. On a phone they lie in the box with the date (.order), because the page grows with its words there and the scene goes with them
    function house() {
        const home = phone() ? document.querySelector('.order') : device();
        if (layers[0].parentElement !== home) home.prepend(...layers);
    }


    /* ---------- The date ---------- */

    // The words follow the cloth: the matrix that takes their box, w x h units, to its four corners. The upright picture of the phones has a cloth of its own
    const upright = () => root.dataset.color.endsWith('.upright.phone');
    function lay() {
        const [w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]] = upright() ? [900, 580, CLOTH_UP] : [1000, 290, CLOTH], k = unit();
        const a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, p = y1 - y2, s = y3 - y2, t = y0 - y1 + y2 - y3, d = a * s - b * p, g = (c * s - b * t) / d, m = (a * t - c * p) / d;
        art.set(document.querySelector('.order'), '--lay', place() !== 'gate' ? null : `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w / k, (x3 - x0 + m * x3) / h, (y3 - y0 + m * y3) / h, 0, m / h / k, 0, 0, 1, 0, x0 * k, y0 * k, 0, 1].map(n => +n.toFixed(9)).join()})`);
    }

    // As large as it can be on one line. Not worked out again for the same date
    function fitDate(again) {
        const box = $('delivery-date'), date = box.querySelector('.rdd-date'), same = date && [date.textContent, unit(), place(), upright(), ...phone() ? [box.clientWidth, getComputedStyle(box).fontSize] : []].join();
        if (same && same === fitted && !again) return;
        fitted = same;
        art.set(box, '--fit', null);
        if (!date) return;
        let fit;
        if (phone() && place() === 'campfire') {      // as wide as its box in the stylesheet
            const words = document.createRange();
            words.selectNodeContents(date);
            fit = box.clientWidth / words.getBoundingClientRect().width;
        } else {
            const pen = document.createElement('canvas').getContext('2d'), { fontWeight, fontSize, fontFamily, letterSpacing } = getComputedStyle(date);
            pen.font = `${fontWeight} ${fontSize} ${fontFamily}`;
            const wide = words => pen.measureText(words).width + words.length * (parseFloat(letterSpacing) || 0);
            // On the upright cloth the year has a line of its own
            fit = upright() ? 872 * unit() / wide(date.firstChild.data) : DATE[place()] * unit() / wide(date.textContent);
        }
        if (fit < 1) art.set(box, '--fit', fit.toFixed(4));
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

    // A message that is a little too long for its place has its lines closer together, then somewhat smaller letters. Never under 12px (stylesheet)
    function tighten() {
        const text = $('message-text'), full = () => text.scrollHeight > text.clientHeight + 1;
        const set = (size, lead, gap) => { art.set(text, '--tight', size); art.set(text, '--lead', lead); art.set(text, '--gap', gap); };
        set(null, null, null);
        art.set(text, '--cut', null);
        if (phone() || !text.offsetWidth) return;
        for (const step of [[1, 1.22, .4], [1, 1.17, .3], [.95, 1.17, .3], [.9, 1.17, .3], ...Look.now.size > 1 ? [[.86, 1.16, .3], [.82, 1.16, .25]] : []]) {
            if (!full()) return;
            set(...step);
        }
        if (!full()) return;
        set(null, null, null);         // it scrolls anyway. The place ends with a whole line then
        const end = text.getBoundingClientRect().top + text.clientHeight, lines = [...text.querySelectorAll('.typed')].flatMap(words => [...words.getClientRects()].map(line => line.bottom + text.scrollTop)).filter(bottom => bottom < end + 2);
        if (lines.length) art.set(text, '--cut', `${Math.max(0, Math.floor(end - Math.max(...lines)))}px`);
    }
    // Is there more of the message below what is shown
    function more() {
        const text = $('message-text');
        art.set(text, 'data-more', text.scrollHeight - text.scrollTop > text.clientHeight + 3 ? '' : null);
    }
    // The small line on the copy key is only shown when it says something the page doesn't, such as that copying was blocked
    const quiet = () => art.set($('copy-dates'), 'data-note', /^(RDD |Needs |Check the dates)/.test($('copy-note').textContent) ? 'quiet' : /^Blocked/.test($('copy-note').textContent) ? 'blocked' : 'shown');

    function follow(id, run) {
        const watcher = new MutationObserver(run);
        watcher.observe($(id), { childList: true, characterData: true, subtree: true });
        art.undo(() => watcher.disconnect());
        run();
    }


    /* ---------- The scene ----------
       On .device: data-on from the first answer until everything is cleared, so that the fire does not go out and light again while a date is changed.
       data-wake while it lights up, data-late until the first drive is over. For another date the scene stays as it is and only the wagon drives */

    function serve(answer, fresh) {
        const scene = device(), was = scene.hasAttribute('data-on');
        if (answer) art.set(scene, 'data-on', '');
        else if (FIELDS.every(id => !$(id).value.trim())) ['data-on', 'data-wake', 'data-late'].forEach(name => art.set(scene, name, null));
        if (answer && fresh && !was && art.moving()) ['data-wake', 'data-late'].forEach(name => art.set(scene, name, ''));
    }

    const color = alaska => artStyle('fantasy').color(Look.options(), Look.now.size, alaska);

    /* Alaska has a weather of its own. Its pictures are fetched when the hand comes near the switch, and put on when it is switched: Look asks
       for the color again, which says 'alaska' then. The scene from before lies over the new one for a moment and fades */
    function fetchAlaska() {
        const { needed, others } = artStyle('fantasy').wears(color($('alaska-toggle').getAttribute('aria-checked') !== 'true'));
        for (const file of Object.values({ ...needed, ...others })) new Image().src = `${artStyle('fantasy').folder}/${file}.webp?v=${VERSION}`;
    }
    // What Settings, the calendar and the other panels are made of is fetched when the hand, the finger or the keyboard comes to a key that opens one
    function fetchPanels() {
        if (paneled === root.dataset.color) return;
        paneled = root.dataset.color;
        for (const file of Object.values(artStyle('fantasy').wears(root.dataset.color).soon)) new Image().src = `${artStyle('fantasy').folder}/${file}.webp?v=${VERSION}`;
    }
    const weather = name => (name || '').split('.')[3];
    function change() {
        const next = root.dataset.color, before = worn;
        const shown = device().hasAttribute('data-on') && place() === 'campfire' ? '--b-night' : '--b-base';
        worn = { color: next, place: place(), night: root.style.getPropertyValue('--b-night'), base: root.style.getPropertyValue('--b-base') };
        if (!before || before.place !== worn.place || weather(before.color) === weather(next) || !art.moving() || before.color.endsWith('phone') !== next.endsWith('phone')) return;
        art.set(was, 'data-going', null);
        void was.offsetWidth;
        art.set(was, '--p', shown === '--b-night' ? before.night : before.base);
        art.set(was, 'data-going', '');
    }

    // After a change of the window, the look or the letters
    function measure() {
        lay();
        fitDate(true);
        tighten();
        more();
    }

    Art.style('fantasy', {
        enter(kit) {
            art = kit;
            worn = fitted = null;
            const scene = device(), line = $('trip-line'), hero = document.querySelector('.hero');
            layers = Object.entries(SCENE).flatMap(([where, names]) => names.map(name => art.add(scene, 'i', `pic pic-${name} ${where === 'both' ? 'at-fire at-gate' : where === 'gate' ? 'at-gate' : 'at-fire'}`)));
            layers.push(was = art.add(scene, 'i', 'pic pic-was'));
            house();
            ['hem', 'banner'].forEach(name => art.add(hero, 'i', `pic pic-${name} at-gate`, hero.firstChild));
            ['path', 'stone1', 'stone2', 'camp'].forEach(name => art.add(line, 'i', `pic pic-${name} at-fire${name === 'stone1' ? ' trip-pack' : ''}`, line.firstChild));
            art.add(line, 'i', 'pic pic-post at-gate');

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
            follow('copy-note', quiet);
            follow('agent-label', () => art.set($('copy-agent'), 'data-note', /^Blocked/.test($('agent-label').textContent) ? 'blocked' : null));

            ['animationend', 'animationcancel'].forEach(type => art.on(scene, type, e => {
                if (e.target.matches(place() === 'gate' ? '.pic-glow' : '.pic-flame')) art.set(scene, 'data-wake', null);         // the longest one
                if (e.animationName.startsWith('ride')) art.set(scene, 'data-late', null);
                if (e.target === was) { art.set(was, 'data-going', null); art.set(was, '--p', null); }
            }));
            ['pointerenter', 'focus'].forEach(type => art.on($('alaska-toggle'), type, fetchAlaska, { once: true }));
            ['pointerover', 'pointerdown', 'focusin'].forEach(type => art.on(scene, type, event => { if (event.target.closest('#settings-open, #check-open, #edit-wording, .pick')) fetchPanels(); }));
            const alaska = new MutationObserver(() => { if (color() !== kept) Look.apply(); });
            alaska.observe(document.body, { attributes: true, attributeFilter: ['data-alaska'] });
            art.undo(() => alaska.disconnect());

            art.on(document.fonts, 'loadingdone', measure);     // on a slow line the letters can come after the page is shown
            // A larger window or a denser screen gets the larger pictures
            kept = root.dataset.color;
            art.on(window, 'resize', () => { if (color() !== kept) Look.apply(); else measure(); });
            change();
            lay();
        },
        date(answer, fresh) {
            fitDate();
            art.set($('trip'), 'data-sum', $('trip').querySelector('.trip-days span') ? '' : null);       // "18 days + 1 day (Sunday)" is longer and has a line of its own
            serve(answer, fresh);
        },
        look() {
            kept = root.dataset.color;
            house();
            if (!art.moving()) ['data-wake', 'data-late'].forEach(name => art.set(device(), name, null));
            change();
            measure();
        },
        leave() { art = was = worn = fitted = layers = paneled = null; }
    });
})();
