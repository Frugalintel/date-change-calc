/* LOOK
   Applies the chosen theme and its options. Loaded first so the page never flashes the wrong look.
   Starting values come from the "CHANGE THE LOOK HERE" block at the top of each stylesheet.
   Only what a visitor changes in Settings is saved, in their own browser. */
const Look = (() => {
    const root = document.documentElement;
    const SIZES = [['1', 'Normal'], ['1.12', 'Large'], ['1.25', 'Largest']];

    // Browser storage can be blocked, so every read and write is allowed to fail quietly
    const store = {
        get(key) { try { return localStorage.getItem(key); } catch { return null; } },
        set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } },
        remove(key) { try { localStorage.removeItem(key); } catch { /* nothing to remove */ } },
        object(key) {
            try {
                const value = JSON.parse(localStorage.getItem(key));
                return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
            } catch { return {}; }
        }
    };

    const canSave = store.set('rddTest', '1');
    store.remove('rddTest');

    /* ---------- Starting values ---------- */

    const css = getComputedStyle(root);
    const fromCss = name => parseFloat(css.getPropertyValue(name)) || 0;
    // Every option of a theme that holds a value, including the ones inside groups
    const optionsOf = theme => theme.options.flatMap(o => o.type === 'group' ? o.options : o).filter(o => o.key);
    const startOf = o => o.type === 'slider' ? Math.round(fromCss(o.css) * (o.scale || 1)) : o.type === 'choice' ? o.start || o.list[0][0] : true;

    const DEFAULTS = { theme: 'wasteland', size: String(fromCss('--text-size') || 1), motion: true, boot: true };
    THEMES.forEach(theme => { DEFAULTS[theme.id] = Object.fromEntries(optionsOf(theme).map(o => [o.key, startOf(o)])); });
    const defaultPaint = css.getPropertyValue('--case').trim();


    /* ---------- Saving ---------- */

    // Anything missing, damaged or out of range falls back to the starting value
    function clean(o, saved, start) {
        if (o.type === 'choice') return o.list.some(([value]) => value === saved) ? saved : start;
        if (o.type === 'switch') return typeof saved === 'boolean' ? saved : start;
        if (saved === null || saved === undefined || saved === '' || !Number.isFinite(Number(saved))) return start;
        return Math.min(o.max, Math.max(o.min, Number(saved)));
    }

    /* Wasteland and the theme `games` share the card Video games (see GAMES_STYLES in themes.js). With the style Wasteland the theme `games`
       is the theme Wasteland, and games.style always says which of them was used last */
    function group(all) {
        if (all.theme === 'games' && all.games.style === 'wasteland') all.theme = 'wasteland';
        else if (all.theme === 'wasteland') all.games.style = 'wasteland';
    }

    // Settings from before there were themes
    function oldSettings() {
        const more = store.object('rddSettings');
        return {
            motion: store.get('animationsEnabled') !== 'false', size: more.size, boot: more.boot,
            wasteland: { ...store.object('pipBoyColors'), scanlines: store.get('scanlineIntensity'), glow: more.glow, finish: more.finish }
        };
    }

    function load() {
        const saved = store.get('rddLook') === null ? oldSettings() : store.object('rddLook');
        const all = {
            theme: THEMES.some(t => t.id === saved.theme) ? saved.theme : DEFAULTS.theme,
            size: SIZES.some(z => z[0] === saved.size) ? saved.size : DEFAULTS.size,
            motion: typeof saved.motion === 'boolean' ? saved.motion : DEFAULTS.motion,
            boot: typeof saved.boot === 'boolean' ? saved.boot : DEFAULTS.boot
        };
        THEMES.forEach(theme => {
            const own = saved[theme.id] && typeof saved[theme.id] === 'object' ? saved[theme.id] : {};
            all[theme.id] = Object.fromEntries(optionsOf(theme).map(o => [o.key, clean(o, own[o.key], DEFAULTS[theme.id][o.key])]));
        });
        group(all);
        return all;
    }

    const now = load();
    const theme = () => THEMES.find(t => t.id === now.theme);
    let touched = [];       // [theme or null, key] for each change in this tab that isn't saved yet

    // Starts from what is saved right now, so another open tab's changes are kept
    function save() {
        const all = load();
        touched.forEach(([id, key]) => { if (id) all[id][key] = now[id][key]; else all[key] = now[key]; });
        touched = [];
        const changed = (values, start) => Object.fromEntries(Object.entries(values).filter(([key, value]) => typeof value !== 'object' && value !== start[key]));
        const out = changed(all, DEFAULTS);
        THEMES.forEach(({ id }) => {
            const own = changed(all[id], DEFAULTS[id]);
            if (Object.keys(own).length) out[id] = own;
        });
        store.set('rddLook', JSON.stringify(out));
    }


    /* ---------- Showing it ---------- */

    // How bright a colour looks, used to keep text readable whatever colour is chosen
    function luminance(h, s, l) {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const channel = n => {
            const k = (n + h / 30) % 12;
            const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
    }
    // The first lightness, from `start` up, that has this much contrast on a dark screen of the same colour
    function readable(hue, saturation, start, contrast) {
        const glass = luminance(hue, saturation / 2, 9);
        let l = start;
        while (l < 100 && (luminance(hue, saturation, l) + 0.05) / (glass + 0.05) < contrast) l++;
        return l;
    }

    // The highest lightness, from `start` down, that is no brighter than `limit`. Keeps scenery behind text calm
    function calm(hue, saturation, start, limit) {
        let l = start;
        while (l > 10 && luminance(hue, saturation, l) > limit) l--;
        return l;
    }

    function apply() {
        const active = theme(), values = now[active.id], start = DEFAULTS[active.id];
        const set = (name, value) => root.style.setProperty(name, value);
        // Text size and motion belong to every theme
        const shared = () => {
            root.dataset.size = now.size;
            root.dataset.motion = now.motion ? 'on' : 'off';
            set('--text-size', now.size);
        };
        const done = () => { Art.show(root.dataset.art); document.dispatchEvent(new Event('look')); };
        // Still loading: the page keeps the theme it has, and this runs again when the files are here
        if (active.ready && !active.ready(values, apply, now.size)) { shared(); return done(); }
        // Take off everything the last theme put on
        root.removeAttribute('style');
        THEMES.forEach(t => optionsOf(t).forEach(o => { if (o.data) delete root.dataset[o.data]; }));
        ['redScreen', 'grid', 'hour', 'art', 'color'].forEach(name => { delete root.dataset[name]; });

        root.dataset.theme = active.id;
        shared();
        optionsOf(active).forEach(o => {
            if (o.css) set(o.css, `${values[o.key] / (o.scale || 1)}${o.unit || ''}`);
            else if (o.data && values[o.key] !== start[o.key]) root.dataset[o.data] = o.type === 'switch' ? 'off' : values[o.key];
        });
        active.finish?.(values, set, { readable, calm, root, size: now.size });
        const bar = document.querySelector('meta[name="theme-color"]');
        if (bar) bar.content = typeof active.browserColor === 'function' ? active.browserColor(values) : active.browserColor;
        done();
    }
    apply();
    // Themes that follow the time of day catch up every few minutes, and when the tab is opened again
    const tick = () => { if (theme().clock && !document.hidden) apply(); };
    setInterval(tick, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', tick);

    // A typing mistake in a data file stops the page from working, so say which file it is
    document.addEventListener('DOMContentLoaded', () => {
        const problem = typeof TRANSIT === 'undefined' ? 'data/transit.js has a typing mistake. Check the commas and brackets.'
            : typeof EXTRA_HOLIDAYS === 'undefined' ? 'data/holidays.js has a typing mistake. Check the commas and quote marks.'
            : typeof MESSAGES === 'undefined' ? 'data/messages.js has a typing mistake. Check the commas and ` marks.'
            : typeof Calc !== 'undefined' && Calc.badClosures.length ? `data/holidays.js: ${Calc.badClosures.join(', ')} is not a date. Write it like 2026-07-16.` : '';
        if (!problem) return;
        const line = document.createElement('p');
        line.className = 'fault';
        line.setAttribute('role', 'alert');
        line.textContent = problem;
        document.body.prepend(line);
    });

    let timer;
    addEventListener('pagehide', () => { if (timer) save(); });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function changed(id, values) {
        const last = now.theme;
        Object.assign(id ? now[id] : now, values);
        Object.keys(values).forEach(key => touched.push([id, key]));
        if (id === 'games') now.theme = id;     // its row Style shows while Wasteland is on too
        group(now);
        if (now.theme !== last || 'theme' in values) touched.push([null, 'theme'], ...['games', 'wasteland'].includes(now.theme) ? [['games', 'style']] : []);
        Art.retry();
        apply();
        clearTimeout(timer);
        timer = setTimeout(() => { timer = null; save(); }, 150);
    }

    return {
        now, theme, store, canSave, defaultPaint, SIZES,
        apply,
        options: () => now[now.theme],                                  // the active theme's values
        change: values => changed(null, values),                        // theme, size, motion, boot
        changeOptions: values => changed('style' in values && theme().card || now.theme, values),
        // One of the video games stays itself. In Boring and Art Box the first style comes back too
        resetOptions: () => changed(now.theme, now.theme === 'games' ? { ...DEFAULTS.games, style: now.games.style } : DEFAULTS[now.theme]),
        reduced: () => reduced.matches,
        moving: () => now.motion && !reduced.matches
    };
})();
