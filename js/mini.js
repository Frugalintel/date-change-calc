/* THE MINI WINDOW
   A small calculator in a window of its own, which stays on top of other programs (Document Picture-in-Picture, in Chrome and Edge
   on a computer). The key for it on the calculator's page is in mini-key.js; mini.html and mini-3d.html show it on a page.
   The rules and the messages are the site's own. */
const MiniWindow = (() => {
    const VERSION = new URL(document.currentScript.src).searchParams.get('v') || '1';
    // Size of each layout's picture in px, and the boxes cut out of it: x, y, width, height (see css/mini.css for where the words go)
    const LAYOUTS = {
        tall: { name: 'Tall', w: 330, h: 566, icon: 'M7 3h10v18H7zM7 15h10' },
        wide: { name: 'Wide', w: 640, h: 270, icon: 'M3 7h18v10H3zM12 7v10' },
        small: { name: 'Small', w: 330, h: 300, icon: 'M5 6h14v12H5z' }
    };
    const COLORS = [['green', 'Green'], ['amber', 'Amber'], ['blue', 'Blue'], ['white', 'White']];
    const KEY = 'rddMini', FIELDS = ['pack', 'load', 'weight', 'distance'];

    const SHELL = `
        <section class="mini" id="mini" aria-label="RDD calculator" data-layout="tall" data-state="empty">
            <div class="case" aria-hidden="true"></div>
            <div class="tube" id="tube">
                <div class="fields">
                    <label class="field"><span>Pack</span><input id="pack" inputmode="numeric" autocomplete="off" placeholder="optional" maxlength="30"><em id="pack-day"></em></label>
                    <label class="field"><span>Pickup</span><input id="load" inputmode="numeric" autocomplete="off" placeholder="MM/DD/YYYY" maxlength="30"><em id="load-day"></em></label>
                    <label class="field"><span>Weight</span><input id="weight" inputmode="numeric" autocomplete="off" maxlength="14"><em>lbs</em></label>
                    <label class="field"><span>Miles</span><input id="distance" inputmode="numeric" autocomplete="off" maxlength="14"><em></em></label>
                </div>
                <div class="alaska" role="radiogroup" aria-label="To or from Alaska">
                    <span aria-hidden="true">Alaska</span>
                    <label title="Not to or from Alaska"><input type="radio" name="alaska" value="off" checked><b>Off</b></label>
                    <label title="Anchorage, Fairbanks, all other areas"><input type="radio" name="alaska" value="standard"><b>+5</b></label>
                    <label title="Adak, Kodiak, Juneau, Ketchikan, Sitka, nearby"><input type="radio" name="alaska" value="remote"><b>+16</b></label>
                    <button type="button" id="clear">Clear</button>
                </div>
                <div class="answer">
                    <p class="day" id="day">RDD</p>
                    <p class="date" id="date"></p>
                    <p class="facts" id="facts"></p>
                    <p class="spread" id="spread"></p>
                    <ul class="warn" id="warn"></ul>
                </div>
                <div class="types" id="types" role="radiogroup" aria-label="Message type"></div>
                <div class="picks">
                    <label>Alaska <select id="alaska-pick" aria-label="To or from Alaska"><option value="off">Off</option><option value="standard">+5</option><option value="remote">+16</option></select></label>
                    <label>Type <select id="type-pick" aria-label="Message type"></select></label>
                    <button type="button" id="clear-small">Clear</button>
                </div>
                <div class="list" id="list" aria-label="Copied so far">
                    <button type="button" data-copy="agent"><i></i>Agent</button>
                    <button type="button" data-copy="message"><i></i>Message</button>
                    <button type="button" data-copy="dpsr"><i></i>DPS</button>
                </div>
            </div>
            <div class="glass" aria-hidden="true"></div>
            <button type="button" class="knob" id="color"><span class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span></button>
            <button type="button" class="size" id="layout"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="layout-icon"/></svg></button>
            <button type="button" class="copy" id="copy"><span id="copy-label">Copy</span><small id="copy-note"></small></button>
            <p class="vh" id="live" aria-live="polite"></p>
        </section>`;

    // `home` is its place on mini.html. On the calculator's page it has none, and only exists on screen while its window is open
    const home = document.getElementById('home');
    const mini = Object.assign(document.createElement('div'), { innerHTML: SHELL }).firstElementChild;
    home?.append(mini);
    // Kept here because the calculator can move to another window, where document.getElementById doesn't find it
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
        document.dispatchEvent(new Event('mini'));       // the key on the calculator's page shows this color
        fit();
    }

    // The whole device grows and shrinks with its window. On the page it has its own size
    function fit() {
        if (!home && !out) return;
        const size = LAYOUTS[look.layout], win = view(), alone = mini.parentElement !== home || document.documentElement.dataset.alone === 'yes';
        const k = alone ? Math.min(win.innerWidth / size.w, win.innerHeight / size.h) : Math.min(1.25, (document.querySelector('main').clientWidth) / size.w);
        mini.style.setProperty('--k', `${Math.max(.8, Math.round(k * 1000) / 1000)}px`);
        mini.style.setProperty('--w', size.w);
        mini.style.setProperty('--h', size.h);
        if (home && mini.parentElement === home && !alone) home.style.minHeight = '';
    }

    // The knob goes on to the next color. A click on one of the little lamps chooses that one
    $('color').addEventListener('click', event => {
        const near = event.detail ? [...mini.querySelectorAll('.dots i')].map(el => { const b = el.getBoundingClientRect(); return Math.hypot(event.clientX - b.left - b.width / 2, event.clientY - b.top - b.height / 2) / b.width; }) : [];
        const lamp = near.findIndex(d => d < 1 && d === Math.min(...near));
        look.color = lamp < 0 ? next(COLORS.map(([id]) => id), look.color) : COLORS[lamp][0];
        wear();
        screen?.set({ color: look.color });
    });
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
    let solid = !home || document.body.dataset.solid === 'yes', light = {};      // solid: the device as real shapes (js/mini-3d.js). mini.html shows the flat one
    const lightOf = layout => light[layout] ??= script(`js/${solid ? 'mini-3d' : 'mini-light'}/${layout}.js`).then(() => window.MiniLight[layout]).catch(() => null);
    // The calculator's page fetches what draws the screen only when the mini window is about to open
    let engine = null;
    const engines = () => engine ??= home ? Promise.resolve() : script('js/mini-screen.js').then(() => script('js/mini-3d.js')).catch(() => { engine = null; });
    async function shine() {
        const turn = ++asked, { layout } = look;
        await engines();
        if (turn !== asked) return;
        if (view().matchMedia('(forced-colors: active)').matches || typeof MiniScreen === 'undefined') return;
        const data = await lightOf(layout);
        if (!data || turn !== asked) return;
        const made = await (solid ? window.Mini3D : MiniScreen)?.make(mini, data).catch(() => null);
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
    const press = part => screen?.set({ down: part, pushed: part, since: 0, up: false });
    [['copy', 'copy'], ['layout', 'size']].forEach(([id, part]) => {
        $(id).addEventListener('pointerdown', () => press(part));
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(name => $(id).addEventListener(name, () => screen?.set({ down: '' })));
    });

    /* ---------- The answer ---------- */

    let type = 'simple', result = null, done = new Set(), blocked = false, hush = false, ask = '';       // ask: what a link said about Alaska that nobody understood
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
        if (ask) list.push(`Link says alaska=${ask}. Set Alaska`);
        if (r.loadNote) list.push(`Pickup is on ${/^S(atur|un)day$/.test(r.loadNote) ? `a ${r.loadNote}` : r.loadNote}`);
        if (r.weight > 30000) list.push(`Check the weight, ${wide(r.weight)} lbs`);
        if (r.distance > 3000 && alaska() === 'off') list.push('Over 3,000 miles. Alaska?');
        if (!filled('message')) list.push('This wording needs a pack date');
        return list;
    }

    // `all` also points out what is still empty
    function update(all = false) {
        const day = id => begun(id) && guess(id) ? Calc.toUS(guess(id)) : input(id);
        const answer = Calc.calculate({ pack: day('pack'), load: day('load'), weight: input('weight'), distance: input('distance'), alaska: alaska() });
        const before = result && `${+result.load}|${+result.rdd}|${+result.pack}`;
        result = answer.errors ? null : answer;
        if (before !== (result && `${+result.load}|${+result.rdd}|${+result.pack}`)) done.clear();
        blocked = false;
        [['pack', 'pack-day'], ['load', 'load-day']].forEach(([id, name]) => {
            const date = Calc.parseDate(day(id));
            $(name).textContent = date ? date.toLocaleDateString('en-US', { weekday: 'short' }) : '';
        });
        const errors = answer.errors || {}, names = { pack: 'packDate', load: 'loadDate', weight: 'weight', distance: 'distance' };
        // While a box is being typed in, it isn't wrong yet. A whole date is
        const wrong = FIELDS.filter(id => errors[names[id]] && (all || (input(id).trim() && ($(id) !== mini.ownerDocument.activeElement || /^\d{2}\/\d{2}\/\d{4}$/.test(input(id))))));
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
        if (shown) days();
        screen?.set({ ready: Boolean(result) });
        $('warn').replaceChildren(...(result ? warnings(result) : wrong.map(id => errors[names[id]])).map(li));
        label();
    }

    /* ---------- The calendar. It lies under the two dates while one of them is being filled in ---------- */

    const el = (tag, name, text = '') => Object.assign(document.createElement(tag), { className: name, textContent: text });
    const small = (name, text, say, run) => { const b = Object.assign(el('button', name, text), { type: 'button', tabIndex: -1, title: say }); b.setAttribute('aria-label', say); b.addEventListener('click', run); return b; };
    const dates = el('div', 'dates'), title = el('strong', 'month'), grid = el('div', 'days'), hint = el('p', 'hint'), head = el('div', 'months');
    let shown = '', month = null, drawn = '', picked = 0;      // shown: the box it is open for. month: the first day of the month it shows
    const same = (a, b) => Boolean(a && b && +a === +b), today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
    const other = id => Calc.parseDate(input(id === 'pack' ? 'load' : 'pack'));
    const start = id => other(id) || today();
    const turn = n => { month = new Date(month.getFullYear(), month.getMonth() + n, 1); days(); screen?.touch(); };
    dates.setAttribute('role', 'group');
    head.append(small('step', '<', 'Previous month', () => turn(-1)), title, small('step', '>', 'Next month', () => turn(1)), small('shut', 'Close', 'Close the calendar', () => shut()));
    dates.append(head, grid, hint);
    $('tube').append(dates);

    /* A date that still misses its year, or part of it: the year that brings it nearest to the other date, so December and January go
       together. Without another date, dates to come are likelier than past ones: from about two months back to ten months ahead */
    function guess(id) {
        const match = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{0,3}))?$/.exec(input(id).trim());
        if (!match) return null;
        const near = other(id) || Calc.addDays(today(), 120), y = near.getFullYear(), part = match[3] || '', away = d => Math.abs(d - near);
        return [y - 1, y, y + 1].filter(year => String(year).startsWith(part) || String(year).slice(2) === part)
            .map(year => Calc.parseDate(`${match[1]}/${match[2]}/${year}`)).filter(date => date && away(date) < 190 * 864e5).sort((a, b) => away(a) - away(b))[0] || null;
    }
    // .../20 is the start of a year, not 2020. What the calendar marks is also what Enter, Tab and Copy take
    const begun = id => /^\d{1,2}[/.-]\d{1,2}[/.-]20$/.test(input(id).trim());
    const chosen = id => (begun(id) ? null : Calc.parseDate(input(id))) || guess(id);

    // `follow`: the month goes along with what is being typed
    function show(id, follow = false) {
        if (shown === id && !follow) return;
        const part = /^(\d{2})\/?\d?$/.exec(input(id)), day = chosen(id) || (follow && part && part[1] >= 1 && part[1] <= 12 ? [0, 1, -1].map(n => new Date(today().getFullYear() + n, part[1] - 1, 1)).sort((a, b) => Math.abs(a - start(id)) - Math.abs(b - start(id)))[0] : null);
        if (day || shown !== id) { const d = day || start(id); month = new Date(d.getFullYear(), d.getMonth(), 1); }
        shown = id;
        mini.dataset.dates = id;
        dates.setAttribute('aria-label', id === 'pack' ? 'Pick the pack date' : 'Pick the pickup date');
        days();
        screen?.touch();
    }
    function shut() {
        if (!shown) return;
        shown = drawn = '';
        delete mini.dataset.dates;
        screen?.touch();
    }
    // The next box that is still empty. False when there is none
    function onward(id) {
        const to = (id === 'pack' ? ['load', 'weight', 'distance'] : ['weight', 'distance']).find(name => !input(name).trim());
        shut();
        if (to) $(to).focus();
        return Boolean(to);
    }
    const rdd = d => `RDD ${d.toLocaleDateString('en-US', { weekday: 'short' })} ${look.layout === 'small' ? short(d) : Calc.toUS(d)}`;
    const names = () => Object.entries(Calc.holidaysFor(month.getFullYear())).filter(([iso]) => iso.startsWith(Calc.toISO(month).slice(0, 7))).sort().map(([iso, name]) => `${+iso.slice(8)} ${name.replace('Martin Luther King Jr.', 'MLK').replace('Thanksgiving Day', 'Thanksgiving')}`);
    // Under the days: what the day under the pointer would give, what is wrong, or the RDD as it is
    function tell(day = null) {
        const answer = day && shown === 'load' && Calc.calculate({ pack: input('pack'), load: Calc.toISO(day), weight: input('weight'), distance: input('distance'), alaska: alaska() });
        const why = day && Calc.nonBusinessReason(day), wrong = $(shown).getAttribute('aria-invalid') === 'true', half = (begun(shown) || !Calc.parseDate(input(shown))) && guess(shown);
        const tight = look.layout === 'small';      // room for a few words only
        hint.textContent = answer && !answer.errors ? rdd(answer.rdd)
            : tight ? (half ? `Enter: ${half.getFullYear()}` : result && !day && !wrong ? rdd(result.rdd) : '')
            : day ? (answer?.errors?.loadDate || why || '')
            : wrong ? (Calc.calculate({ pack: input('pack'), load: input('load') }).errors?.[shown === 'pack' ? 'packDate' : 'loadDate'] || '')
            : half ? `Enter for ${Calc.toUS(half)}`
            : result ? rdd(result.rdd) : names().join(', ') || 'No federal holidays';
    }
    function days() {
        const y = month.getFullYear(), m = month.getMonth(), mark = chosen(shown), beside = other(shown), now = today(), key = [shown, +month].join();
        title.textContent = month.toLocaleDateString('en-US', { month: look.layout === 'small' ? 'short' : 'long', year: 'numeric' });
        if (key !== drawn) {
            drawn = key;
            const count = new Date(y, m + 1, 0).getDate(), before = month.getDay();
            grid.style.setProperty('--weeks', Math.ceil((before + count) / 7));
            grid.replaceChildren(...['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(name => { const s = el('span', '', name); s.setAttribute('aria-hidden', 'true'); return s; }), ...Array.from({ length: count }, (_, i) => {
                const date = new Date(y, m, i + 1), why = Calc.nonBusinessReason(date), name = Calc.holidaysFor(y)[Calc.toISO(date)];
                const b = small('', i + 1, Calc.toLong(date) + (name ? `, ${name}` : ''), () => pick(date));
                b.removeAttribute('title');
                b.date = date;
                if (!i) b.style.gridColumnStart = before + 1;
                b.dataset.free = Boolean(why);
                b.addEventListener('pointerenter', () => tell(date));
                return b;
            }));
        }
        grid.querySelectorAll('button').forEach(b => {
            b.setAttribute('aria-pressed', same(b.date, mark));
            b.dataset.mark = same(b.date, beside) ? 'other' : same(b.date, now) ? 'today' : '';
        });
        tell();
    }
    function pick(date) {
        const id = shown;
        if (!id) return;
        picked = performance.now();
        $(id).value = Calc.toUS(date);
        if (!onward(id)) $(id).setSelectionRange(10, 10);
        update();
    }
    grid.addEventListener('pointerleave', () => { if (shown) { tell(); screen?.touch(); } });
    dates.addEventListener('pointerdown', event => event.preventDefault());
    dates.addEventListener('mousedown', event => event.preventDefault());      // the box keeps the cursor
    let rolled = 0;
    dates.addEventListener('wheel', event => {
        event.preventDefault();
        if (event.timeStamp - rolled < 140 || Math.abs(event.deltaY) < 4) return;
        rolled = event.timeStamp;
        turn(Math.sign(event.deltaY));
    }, { passive: false });
    // The second half of a double-click would press what comes up in the place of the day
    ['mousedown', 'click'].forEach(name => $('tube').addEventListener(name, event => { if (event.detail > 1 && performance.now() - picked < 500) { event.preventDefault(); event.stopPropagation(); } }, true));
    mini.addEventListener('focusin', event => {
        if (event.target.id !== left) left = '';
        // Screen readers put the focus on a day before they press it. The cursor belongs in the box
        if (shown && dates.contains(event.target)) { hush = true; $(shown).focus({ preventScroll: true }); hush = false; return; }
        if (shown && event.target !== $(shown) && !FIELDS.slice(0, 2).includes(event.target.id)) shut();
    });

    /* ---------- Copying ---------- */

    // In the visitor's own words, if they changed them in Settings
    function wording(what) {
        const id = what === 'agent' ? AGENT_REPLY.id : what === 'dpsr' ? 'dpsr' : type;
        if (typeof App !== 'undefined') return App.messageFor(id);
        let own = null;
        try { own = JSON.parse(localStorage.getItem('rddMessages'))?.[id]; } catch { /* nothing saved, or not allowed */ }
        return { ...[...MESSAGES, AGENT_REPLY].find(m => m.id === id), ...(typeof own?.text === 'string' && { text: own.text, textNoPack: typeof own.textNoPack === 'string' ? own.textNoPack : null }) };
    }
    const filled = what => { const text = result ? Calc.fillMessage(wording(what), result) : ''; return text.trim() && text; };
    function label() {
        const { name, about } = wording('message');
        $('copy-label').textContent = blocked ? 'Blocked' : done.has(`message ${type}`) ? 'Copied' : 'Copy';
        $('copy-note').textContent = blocked ? 'Use Ctrl+C' : name;
        $('copy').title = about;
        $('copy').setAttribute('aria-disabled', !filled('message'));
        mini.querySelectorAll('[name="type"]').forEach(el => { el.checked = el.value === type; });
        $('type-pick').value = type;
        $('alaska-pick').value = alaska();
        mini.querySelectorAll('[data-copy]').forEach(el => {
            const ticked = el.dataset.copy === 'message' ? [...done].some(x => x.startsWith('message')) : done.has(el.dataset.copy);
            el.dataset.done = ticked;
            el.setAttribute('aria-disabled', !filled(el.dataset.copy));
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
        hush = true;      // the calendar stays shut
        focused?.focus({ preventScroll: true });
        hush = false;
        return ok;
    }
    // Goes to a box. If there is something wrong in it, the calendar stays shut, so the reason can be read
    function point(box) { hush = Boolean(box.value.trim()); box.focus(); hush = false; }
    async function copy(what) {
        FIELDS.slice(0, 2).forEach(tidy);
        update();
        if (!result) {
            update(true);
            shut();
            point(mini.querySelector('[aria-invalid="true"]') || $('load'));
            return;
        }
        const text = filled(what);
        if (!text) return;      // the warning says why
        const ok = await write(text);
        blocked = !ok && what;
        if (ok) done.add(what === 'message' ? `message ${type}` : what);
        if (ok && what === 'message' && type === 'dpsr') done.add('dpsr');
        label();
        if (ok && typeof App !== 'undefined') App.forgetCopy();       // "Copied" on the page is about something else now
        if (ok) screen?.set({ flash: 1 });
        $('live').textContent = ok ? `${wording(what).name} copied. RDD ${Calc.toLong(result.rdd)}.` : 'Copying was blocked.';
    }
    $('copy').addEventListener('click', event => { if (!event.detail) { press('copy'); screen?.set({ down: '' }); } copy('message'); });      // also goes down for Enter and Space
    mini.querySelectorAll('[data-copy]').forEach(el => el.addEventListener('click', () => copy(el.dataset.copy)));
    mini.addEventListener('copy', event => {
        const text = blocked && filled(blocked);
        if (!text) return;
        event.clipboardData.setData('text/plain', text);
        event.preventDefault();
    });
    // Another wording: what was copied is not what would be copied now
    const reworded = () => { done.clear(); update(); };
    document.addEventListener('wording', reworded);
    addEventListener('storage', event => { if (event.key === 'rddMessages') reworded(); });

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
    function tidy(id) { const date = chosen(id); if (date) $(id).value = Calc.toUS(date); }
    let left = '';      // the box that had the cursor when another program came in front
    FIELDS.forEach((id, i) => {
        const date = i < 2;
        $(id).addEventListener('input', event => {
            if (date) slashes(event);
            // Typed to the end: the calendar has done its work
            if (date && /^\d{2}\/\d{2}\/\d{4}$/.test(input(id)) && Calc.parseDate(input(id))) shut(); else if (date) show(id, true);
            update();
        });
        // Clicking another program also takes the focus away. The box is then still the one being filled in
        $(id).addEventListener('blur', () => { if ($(id) === mini.ownerDocument.activeElement) { left = id; return; } if (date) tidy(id); update(); });
        // Back from another program everything stays as it was: a calendar that opens now would catch the click
        $(id).addEventListener('focus', () => {
            const back = left === id;
            left = '';
            if (back) return;
            $(id).select();
            if (date && !hush) show(id);
        });
        // The first click in a box selects what is in it, so typing replaces it
        $(id).addEventListener('mousedown', event => { if ($(id) !== mini.ownerDocument.activeElement && !event.button) { event.preventDefault(); $(id).focus(); } });
        if (!date) return;
        $(id).dataset.date = 'yes';      // js/mini-screen.js shows what is still missing of MM/DD/YYYY
        $(id).addEventListener('click', () => show(id));
        $(id).addEventListener('paste', event => {
            const day = Calc.parseDate(event.clipboardData?.getData('text'));
            if (!day) return;
            event.preventDefault();
            $(id).value = Calc.toUS(day);
            shut();
            update();
        });
        $(id).addEventListener('keydown', event => {
            if (event.key === 'Escape' && shown) { event.preventDefault(); return shut(); }
            if (event.key === 'Tab') return shut();      // so that Tab finds the boxes under the calendar
            const step = { ArrowUp: 1, ArrowDown: -1 }[event.key], months = { PageUp: -1, PageDown: 1 }[event.key];
            if (!step && !months || event.altKey) return;
            event.preventDefault();
            const day = chosen(id);
            if (!day) $(id).value = Calc.toUS(start(id));
            else if (step) $(id).value = Calc.toUS(Calc.addDays(day, step));
            else $(id).value = Calc.toUS(new Date(day.getFullYear(), day.getMonth() + months, Math.min(day.getDate(), new Date(day.getFullYear(), day.getMonth() + months + 1, 0).getDate())));
            show(id, true);
            update();
        });
    });
    mini.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || !event.target.matches('input, select')) return;
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) { shut(); return void copy('message'); }
        FIELDS.slice(0, 2).forEach(tidy);
        if (shown && Calc.parseDate(input(shown)) && onward(shown)) return update();
        update(true);
        const wrong = mini.querySelector('[aria-invalid="true"]');
        shut();      // first, so that the boxes under it can be reached
        if (wrong) point(wrong);
    });
    mini.addEventListener('change', event => {
        const { name, value, id } = event.target;
        if (name === 'alaska' || id === 'alaska-pick') ask = '';
        if (id === 'alaska-pick') mini.querySelector(`[name="alaska"][value="${value}"]`).checked = true;
        if (name === 'type' || id === 'type-pick') type = value;
        if (name || id.endsWith('-pick')) update();
    });
    const clear = () => {
        ask = '';
        FIELDS.forEach(id => { $(id).value = ''; });
        mini.querySelector('[name="alaska"]').checked = true;
        update();
        $('pack').focus();
    };
    $('clear').addEventListener('click', clear);
    $('clear-small').addEventListener('click', clear);

    /* ---------- Its own window ---------- */

    const floats = 'documentPictureInPicture' in window;
    let out = null, plain = null;       // plain: the ordinary window, in browsers without the other kind
    const note = text => { if (status) status.textContent = text; };
    const told = () => { if (open) open.textContent = out ? 'Bring it back' : 'Open mini window'; document.dispatchEvent(new Event('mini')); };

    // Entries from elsewhere: { pack, load, weight, distance, alaska, type }. Without `load` the boxes stay as they are
    function take(given) {
        if (!given) return;
        if ('load' in given) {
            FIELDS.forEach(id => { $(id).value = given[id] || ''; });
            ask = given.ask || '';
            (mini.querySelector(`[name="alaska"][value="${CSS.escape(given.alaska || 'off')}"]`) || mini.querySelector('[name="alaska"]')).checked = true;
        }
        if (MESSAGES.some(({ id }) => id === given.type)) type = given.type;
        update();
    }
    function back() {
        out = null;
        dark();
        shut();
        if (home) {
            home.append(mini);
            home.style.minHeight = '';
            home.removeAttribute('data-away');
            fit();
            shine();
        } else mini.remove();
        note('');
        told();
    }
    // Opens the window, or closes it. Says whether it went well: 'open', 'plain' (an ordinary window), 'closed' or 'blocked'
    async function toggle(given) {
        if (out) { out.close(); return 'closed'; }
        const size = LAYOUTS[look.layout];
        if (!floats) {
            if (plain && !plain.closed && !given) { plain.focus(); return 'plain'; }       // opening it again would empty it
            // No window that stays on top here: a small ordinary one, with its own copy of the calculator. The entries go after the #, which is never sent
            const other = plain = window.open(`${home ? location.pathname : 'mini-3d.html'}?window=1${given ? `#${new URLSearchParams(given)}` : ''}`, 'rddMini', `popup,width=${size.w},height=${size.h}`);
            note(other ? "This browser can't keep it on top. It opened as an ordinary small window." : 'The browser blocked the window. Allow pop-ups for this page and try again.');
            other?.focus();
            return other ? 'plain' : 'blocked';
        }
        try {
            out = await documentPictureInPicture.requestWindow({ width: size.w, height: size.h });
        } catch (error) {
            out = null;
            note(`The browser didn't open it: ${error.message}`);
            return 'blocked';
        }
        const doc = out.document, now = out;
        doc.documentElement.lang = 'en';
        doc.documentElement.dataset.alone = 'yes';
        doc.documentElement.style.background = '#0c0d0a';
        doc.title = 'RDD';
        const dressed = new Promise(done => doc.head.append(Object.assign(doc.createElement('link'), { onload: done, onerror: done, rel: 'stylesheet', href: new URL(`css/mini.css?v=${VERSION}`, location.href).href })));
        if (home) { home.style.minHeight = '8rem'; home.dataset.away = 'yes'; }
        dark();
        doc.body.append(mini);
        take(given);
        note('The mini window is open. Keep this tab open.');
        told();
        out.addEventListener('resize', fit);
        out.addEventListener('pagehide', back, { once: true });
        fit();
        dressed.then(() => { if (out === now) { fit(); shine(); } });      // the screen is measured from the styles
        (result ? $('copy') : $('load')).focus();
        return 'open';
    }
    open?.addEventListener('click', event => event.detail > 1 || toggle());
    const handed = () => { if (location.hash.includes('=')) take(Object.fromEntries(new URLSearchParams(location.hash.slice(1)))); };
    if (home) {
        if (new URLSearchParams(location.search).has('window')) document.documentElement.dataset.alone = 'yes';
        addEventListener('resize', fit);
        addEventListener('hashchange', handed);
    }

    wear();
    update();
    if (home) { handed(); shine(); }

    return { toggle, warm: () => { engines(); lightOf(look.layout); }, isOpen: () => Boolean(out), keeps: () => floats || Boolean(plain && !plain.closed), color: () => look.color };
})();
