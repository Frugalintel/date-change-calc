/* MINI WINDOW (test)
   The small calculator of mini.html. It can move into a window of its own that stays on top of other programs
   (Document Picture-in-Picture, in Chrome and Edge on a computer). The rules and the messages are the site's own. */
(() => {
    const VERSION = '1';
    // Size of each layout's picture in px, and the boxes cut out of it: x, y, width, height (see css/mini.css for where the words go)
    const LAYOUTS = {
        tall: { name: 'Tall', w: 330, h: 566, icon: 'M7 3h10v18H7zM7 15h10' },
        wide: { name: 'Wide', w: 640, h: 270, icon: 'M3 7h18v10H3zM12 7v10' },
        small: { name: 'Small', w: 330, h: 300, icon: 'M5 6h14v12H5z' }
    };
    const COLORS = [['green', 'Green'], ['amber', 'Amber'], ['blue', 'Blue'], ['white', 'White']];
    const KEY = 'rddMini', FIELDS = ['pack', 'load', 'weight', 'distance'];

    // Kept here because the calculator can move to another window, where document.getElementById doesn't find it
    const mini = document.getElementById('mini'), home = document.getElementById('home');
    const all = Object.fromEntries([...mini.querySelectorAll('[id]')].map(el => [el.id, el]));
    const $ = id => all[id];
    const status = document.getElementById('status'), open = document.getElementById('open');
    const view = () => mini.ownerDocument.defaultView;
    const wide = text => text.toLocaleString('en-US');

    /* ---------- Color and layout ---------- */

    let look = { color: 'green', layout: 'tall' };
    try { look = { ...look, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* nothing saved, or not allowed */ }
    if (!LAYOUTS[look.layout]) look.layout = 'tall';
    if (!COLORS.some(([id]) => id === look.color)) look.color = 'green';
    const next = (list, now) => list[(list.indexOf(now) + 1) % list.length];
    const picture = name => `url("${new URL(`images/mini/${name}.webp?v=${VERSION}`, location.href)}")`;

    function wear() {
        const { layout, color } = look, name = `${layout}-${color}`;
        mini.dataset.layout = layout;
        mini.dataset.color = color;
        mini.style.setProperty('--case', picture(name));
        mini.style.setProperty('--key', picture(`${name}-key`));
        const colors = COLORS.map(([id]) => id), layouts = Object.keys(LAYOUTS);
        const say = `Screen color: ${COLORS.find(([id]) => id === color)[1]}. Next: ${COLORS.find(([id]) => id === next(colors, color))[1]}`;
        $('color').title = say; $('color').setAttribute('aria-label', say);
        const then = LAYOUTS[next(layouts, layout)].name, words = `Layout: ${LAYOUTS[layout].name}. Next: ${then}`;
        $('layout').title = words; $('layout').setAttribute('aria-label', words);
        $('layout-icon').setAttribute('d', LAYOUTS[next(layouts, layout)].icon);
        try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* the choice lasts until the page closes */ }
        fit();
    }

    // The whole device grows and shrinks with its window. On the page it has its own size
    function fit() {
        const size = LAYOUTS[look.layout], win = view(), alone = mini.parentElement !== home || document.documentElement.dataset.alone === 'yes';
        const k = alone ? Math.min(win.innerWidth / size.w, win.innerHeight / size.h) : Math.min(1.25, (document.querySelector('main').clientWidth) / size.w);
        mini.style.setProperty('--k', `${Math.max(.8, Math.round(k * 1000) / 1000)}px`);
        mini.style.setProperty('--w', size.w);
        mini.style.setProperty('--h', size.h);
        home.style.minHeight = mini.parentElement === home && !alone ? '' : home.style.minHeight;
    }

    $('color').addEventListener('click', () => { look.color = next(COLORS.map(([id]) => id), look.color); wear(); screen?.set({ color: look.color }); });
    $('layout').addEventListener('click', () => {
        const win = view(), size = LAYOUTS[look.layout], k = Math.max(.9, Math.min(win.innerWidth / size.w, win.innerHeight / size.h));
        look.layout = next(Object.keys(LAYOUTS), look.layout);
        if (win !== window || document.documentElement.dataset.alone === 'yes') {
            const now = LAYOUTS[look.layout];
            try { win.resizeTo(Math.round(now.w * k) + win.outerWidth - win.innerWidth, Math.round(now.h * k) + win.outerHeight - win.innerHeight); } catch { /* the device then fits itself into the window as it is */ }
        }
        dark();
        wear();
        shine();
    });

    /* ---------- The living screen (js/mini-screen.js). Without it the plain look stays ---------- */

    let screen = null, asked = 0;
    const script = src => new Promise((done, fail) => document.head.append(Object.assign(document.createElement('script'), { src: `${src}?v=${VERSION}`, onload: done, onerror: fail })));
    let solid = document.body.dataset.solid === 'yes', light = {};      // solid: mini-3d.html, the device as real shapes (js/mini-3d.js)
    const lightOf = layout => light[layout] ??= script(`js/${solid ? 'mini-3d' : 'mini-light'}/${layout}.js`).then(() => window.MiniLight[layout]).catch(() => null);
    async function shine() {
        const turn = ++asked, { layout } = look;
        if (view().matchMedia('(forced-colors: active)').matches || typeof MiniScreen === 'undefined') return;
        const data = await lightOf(layout);
        if (!data || turn !== asked) return;
        const made = await (solid ? window.Mini3D : MiniScreen).make(mini, data).catch(() => null);
        if (turn !== asked) return void made?.stop();
        // No real graphics card: real shapes would be slow, the flat glass screen is quick enough
        if (!made && solid) { solid = false; light = {}; return shine(); }
        screen?.stop();
        screen = made;
        // The keys stand up from the housing, so they are seen a little further out
        Object.entries(screen && data.boxes || {}).forEach(([id, box]) => ['--bx', '--by', '--bw', '--bh'].forEach((name, i) => $(id).style.setProperty(name, box[i])));
        if (screen) { screen.lost = () => { screen?.stop(); screen = null; setTimeout(shine, 1000); }; window.miniScreen = screen; }
        // The other layouts come quietly afterwards
        setTimeout(() => Object.keys(LAYOUTS).forEach(lightOf), 2500);
    }
    function dark() { asked++; screen?.stop(); screen = null; ['color', 'layout', 'copy'].forEach(id => $(id).removeAttribute('style')); }
    [['copy', 'copy'], ['layout', 'size']].forEach(([id, part]) => {
        $(id).addEventListener('pointerdown', () => screen?.set({ down: part }));
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(name => $(id).addEventListener(name, () => screen?.set({ down: '' })));
    });

    /* ---------- The answer ---------- */

    let type = 'simple', result = null, done = new Set(), blocked = false;
    const input = name => $(name).value;
    const alaska = () => mini.querySelector('[name="alaska"]:checked').value;
    const short = d => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    const weekday = d => d.toLocaleDateString('en-US', { weekday: 'long' });
    const li = text => Object.assign(document.createElement('li'), { textContent: `! ${text}` });
    const MUST = [['load', 'loadDate', 'pickup'], ['weight', 'weight', 'weight'], ['distance', 'distance', 'miles']];

    MESSAGES.forEach(({ id, name, about }) => {
        const label = document.createElement('label'), radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'type', value: id });
        label.title = about;
        label.append(radio, Object.assign(document.createElement('b'), { textContent: name }));
        $('types').append(label);
        $('type-pick').append(new Option(name, id));
    });

    function warnings(r) {
        const list = [], away = Math.round((r.load - new Date()) / 864e5);
        if (away < -180 || away > 550) list.push(`Check the pickup year, ${r.load.getFullYear()}`);
        if (r.loadNote) list.push(`Pickup is on ${/^S(atur|un)day$/.test(r.loadNote) ? `a ${r.loadNote}` : r.loadNote}`);
        if (r.weight > 30000) list.push(`Check the weight, ${wide(r.weight)} lbs`);
        if (r.distance > 3000 && alaska() === 'off') list.push('Over 3,000 miles. Alaska?');
        return list;
    }

    // `all` also points out what is still empty
    function update(all = false) {
        const answer = Calc.calculate({ pack: input('pack'), load: input('load'), weight: input('weight'), distance: input('distance'), alaska: alaska() });
        const before = result && `${+result.load}|${+result.rdd}|${+result.pack}`;
        result = answer.errors ? null : answer;
        if (before !== (result && `${+result.load}|${+result.rdd}|${+result.pack}`)) done.clear();
        blocked = false;
        [['pack', 'pack-day'], ['load', 'load-day']].forEach(([id, day]) => {
            const date = Calc.parseDate(input(id));
            $(day).textContent = date ? date.toLocaleDateString('en-US', { weekday: 'short' }) : '';
        });
        const errors = answer.errors || {}, names = { pack: 'packDate', load: 'loadDate', weight: 'weight', distance: 'distance' };
        // While a box is being typed in, it isn't wrong yet
        const wrong = FIELDS.filter(id => errors[names[id]] && (all || (input(id).trim() && $(id) !== mini.ownerDocument.activeElement)));
        FIELDS.forEach(id => $(id).setAttribute('aria-invalid', wrong.includes(id)));

        mini.dataset.state = result ? 'ready' : 'empty';
        if (result) {
            const extra = Math.round((result.rdd - result.rawRdd) / 864e5), long = Calc.toLong(result.rdd).replace(/^\w+, /, '');
            $('day').textContent = `RDD ${weekday(result.rdd)}`;
            $('date').textContent = long;
            mini.style.setProperty('--letters', long.length);
            $('facts').textContent = [`${result.baseDays} days`, result.portDays && `${result.portDays} Alaska`, extra && `${extra} (${result.movedFrom.replace(/^Saturday$/, 'weekend')})`].filter(Boolean).join(' + ') + `, ${result.peak ? 'peak' : 'non-peak'}`;
            $('spread').textContent = `Spread ${short(result.earliest)} to ${short(result.latest)}`;
        } else {
            const missing = MUST.filter(([id]) => !input(id).trim()).map(([, , word]) => word);
            $('day').textContent = 'RDD';
            $('date').textContent = wrong.length ? '' : missing.length ? `Enter ${missing.join(', ').replace(/, (\w+)$/, ' and $1')}` : '';
            $('facts').textContent = $('spread').textContent = '';
        }
        screen?.set({ ready: Boolean(result) });
        $('warn').replaceChildren(...(result ? warnings(result) : wrong.map(id => errors[names[id]])).map(li));
        label();
    }

    /* ---------- Copying ---------- */

    const wording = what => what === 'agent' ? AGENT_REPLY : MESSAGES.find(({ id }) => id === (what === 'dpsr' ? 'dpsr' : type));
    function label() {
        const { name, about } = wording('message');
        $('copy-label').textContent = blocked ? 'Blocked' : done.has(`message ${type}`) ? 'Copied' : 'Copy';
        $('copy-note').textContent = blocked ? 'Use Ctrl+C' : name;
        $('copy').title = about;
        $('copy').setAttribute('aria-disabled', !result);
        mini.querySelectorAll('[name="type"]').forEach(el => { el.checked = el.value === type; });
        $('type-pick').value = type;
        $('alaska-pick').value = alaska();
        mini.querySelectorAll('[data-copy]').forEach(el => {
            const ticked = el.dataset.copy === 'message' ? [...done].some(x => x.startsWith('message')) : done.has(el.dataset.copy);
            el.dataset.done = ticked;
            el.setAttribute('aria-disabled', !result);
            const words = { agent: 'agent reply', message: `${name} message`, dpsr: 'DPS remark' }[el.dataset.copy];
            el.title = ticked ? `Copied. Copy the ${words} again` : `Copy the ${words}`;
            el.setAttribute('aria-label', el.title);
        });
    }
    async function write(text) {
        const win = view(), doc = mini.ownerDocument;
        try { await win.navigator.clipboard.writeText(text); return true; } catch { /* try the older way */ }
        const area = Object.assign(doc.createElement('textarea'), { value: text, className: 'vh' }), focused = doc.activeElement;
        mini.append(area);
        area.select();
        let ok = false;
        try { ok = doc.execCommand('copy'); } catch { /* reported by copy() */ }
        area.remove();
        focused?.focus({ preventScroll: true });
        return ok;
    }
    async function copy(what) {
        FIELDS.slice(0, 2).forEach(tidy);
        if (!result) {
            update(true);
            (mini.querySelector('[aria-invalid="true"]') || $('load')).focus();
            return;
        }
        const ok = await write(Calc.fillMessage(wording(what), result));
        blocked = !ok;
        if (ok) done.add(what === 'message' ? `message ${type}` : what);
        if (ok && what === 'message' && type === 'dpsr') done.add('dpsr');
        label();
        $('live').textContent = ok ? `${wording(what).name} copied. RDD ${Calc.toLong(result.rdd)}.` : 'Copying was blocked.';
    }
    $('copy').addEventListener('click', () => copy('message'));
    mini.querySelectorAll('[data-copy]').forEach(el => el.addEventListener('click', () => copy(el.dataset.copy)));

    /* ---------- Typing ---------- */

    // Adds the slashes while typing at the end of the box, as on the main page
    function slashes(event) {
        const el = event.target;
        if (!/^insert(Text|CompositionText)$/.test(event.inputType) || event.data?.length !== 1 || el.selectionStart !== el.value.length) return;
        const text = el.value
            .replace(/^\d{1,2}\/\d{1,2}\/\d{4}(\d)$/, '$1')
            .replace(/\/[/.\- ]$/, '/')
            .replace(/^(0[1-9]|1[0-2])(\d)$/, '$1/$2')
            .replace(/^(\d{1,2}\/\d{2})(\d)$/, '$1/$2')
            .replace(/^([3-9])$/, '0$1/')
            .replace(/^(0[1-9]|1[0-2])$/, '$1/')
            .replace(/^(\d{1,2}\/)([4-9])$/, '$10$2/')
            .replace(/^(\d{1,2}\/\d{2})$/, '$1/');
        if (text !== el.value) el.value = text;
    }
    function tidy(id) { const date = Calc.parseDate(input(id)); if (date) $(id).value = Calc.toUS(date); }
    FIELDS.forEach((id, i) => {
        const date = i < 2;
        $(id).addEventListener('input', event => { if (date) slashes(event); update(); });
        $(id).addEventListener('blur', () => { if (date) tidy(id); update(); });
        $(id).addEventListener('focus', () => $(id).select());
        if (!date) return;
        $(id).addEventListener('paste', event => {
            const day = Calc.parseDate(event.clipboardData?.getData('text'));
            if (!day) return;
            event.preventDefault();
            $(id).value = Calc.toUS(day);
            update();
        });
        $(id).addEventListener('keydown', event => {
            const step = { ArrowUp: 1, ArrowDown: -1 }[event.key], day = step && Calc.parseDate(input(id));
            if (!day) return;
            event.preventDefault();
            $(id).value = Calc.toUS(Calc.addDays(day, step));
            update();
        });
    });
    mini.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !event.target.matches('input, select')) return;
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) return void copy('message');
        FIELDS.slice(0, 2).forEach(tidy);
        update(true);
        mini.querySelector('[aria-invalid="true"]')?.focus();
    });
    mini.addEventListener('change', event => {
        const { name, value, id } = event.target;
        if (id === 'alaska-pick') mini.querySelector(`[name="alaska"][value="${value}"]`).checked = true;
        if (name === 'type' || id === 'type-pick') type = value;
        if (name || id.endsWith('-pick')) update();
    });
    const clear = () => {
        FIELDS.forEach(id => { $(id).value = ''; });
        mini.querySelector('[name="alaska"]').checked = true;
        update();
        $('pack').focus();
    };
    $('clear').addEventListener('click', clear);
    $('clear-small').addEventListener('click', clear);

    /* ---------- Its own window ---------- */

    const floats = 'documentPictureInPicture' in window;
    let out = null;
    function back() {
        out = null;
        dark();
        home.append(mini);
        home.style.minHeight = '';
        home.removeAttribute('data-away');
        open.textContent = 'Open mini window';
        status.textContent = '';
        fit();
        shine();
    }
    open.addEventListener('click', async () => {
        if (out) return void out.close();
        const size = LAYOUTS[look.layout];
        if (!floats) {
            // No window that stays on top here: a small ordinary one, with its own copy of the calculator
            const other = window.open(`${location.pathname}?window=1`, 'rddMini', `popup,width=${size.w},height=${size.h}`);
            status.textContent = other ? "This browser can't keep it on top. It opened as an ordinary small window." : 'The browser blocked the window. Allow pop-ups for this page and try again.';
            return;
        }
        try {
            out = await documentPictureInPicture.requestWindow({ width: size.w, height: size.h });
        } catch (error) {
            out = null;
            status.textContent = `The browser didn't open it: ${error.message}`;
            return;
        }
        const doc = out.document;
        doc.documentElement.lang = 'en';
        doc.documentElement.dataset.alone = 'yes';
        doc.title = 'RDD';
        doc.head.append(Object.assign(doc.createElement('link'), { rel: 'stylesheet', href: document.querySelector('link[rel="stylesheet"]').href }));
        home.style.minHeight = '8rem';
        dark();
        doc.body.append(mini);
        home.dataset.away = 'yes';
        open.textContent = 'Bring it back';
        status.textContent = 'The mini window is open. Keep this tab open.';
        out.addEventListener('resize', fit);
        out.addEventListener('pagehide', back, { once: true });
        fit();
        shine();
        (result ? $('copy') : $('load')).focus();
    });
    if (new URLSearchParams(location.search).has('window')) document.documentElement.dataset.alone = 'yes';
    addEventListener('resize', fit);

    wear();
    update();
    shine();
})();
