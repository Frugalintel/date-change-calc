/* LOOK
   Colour, paint, glow and text size. Loaded first so the page never flashes the wrong colour.
   The starting look comes from the "CHANGE THE LOOK HERE" block in css/styles.css.
   Only what a visitor changes in Settings is saved, in their own browser. */
const Look = (() => {
    const root = document.documentElement;

    const PRESETS = [
        { name: 'Phosphor', hue: 151, saturation: 89, lightness: 55 },
        { name: 'Amber', hue: 39, saturation: 100, lightness: 63 },
        { name: 'Cool blue', hue: 204, saturation: 90, lightness: 68 },
        { name: 'White', hue: 150, saturation: 8, lightness: 90 },
        { name: 'Radium', hue: 84, saturation: 80, lightness: 57 },
        { name: 'Coolant', hue: 180, saturation: 66, lightness: 50 },
        { name: 'Red alert', hue: 8, saturation: 95, lightness: 66 },
        { name: 'Ultraviolet', hue: 285, saturation: 85, lightness: 76 }
    ];
    // Each name here has a matching [data-finish] line in styles.css
    const FINISHES = [['olive', 'Olive'], ['gunmetal', 'Gunmetal'], ['sand', 'Sand'], ['oxide', 'Oxide'], ['blackout', 'Blackout']];
    const SIZES = [['1', 'Normal'], ['1.12', 'Large'], ['1.25', 'Largest']];
    const LIMITS = { hue: [0, 360], saturation: [0, 100], lightness: [25, 95], glow: [0, 100], scanlines: [0, 100] };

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

    const css = getComputedStyle(root);
    const fromCss = (name, fallback) => { const n = parseFloat(css.getPropertyValue(name)); return Number.isFinite(n) ? n : fallback; };
    const DEFAULTS = {
        hue: fromCss('--hue', 151), saturation: fromCss('--saturation', 89), lightness: fromCss('--brightness', 55),
        glow: fromCss('--glow', .5) * 100, scanlines: fromCss('--scanlines', .3) * 100,
        finish: 'olive', size: String(fromCss('--text-size', 1)), motion: true, boot: true
    };
    const defaultPaint = css.getPropertyValue('--case').trim();
    const canSave = store.set('rddTest', '1');
    store.remove('rddTest');

    // Anything missing, damaged or out of range falls back to the default
    const number = (key, saved) => {
        if (saved === null || saved === undefined || saved === '' || !Number.isFinite(Number(saved))) return DEFAULTS[key];
        return Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], Number(saved)));
    };
    function load() {
        const color = store.object('pipBoyColors');     // this name and the next two are from version 1
        const more = store.object('rddSettings');
        return {
            hue: number('hue', color.hue), saturation: number('saturation', color.saturation), lightness: number('lightness', color.lightness),
            scanlines: number('scanlines', store.get('scanlineIntensity')),
            motion: store.get('animationsEnabled') !== 'false',
            glow: number('glow', more.glow),
            finish: FINISHES.some(f => f[0] === more.finish) ? more.finish : DEFAULTS.finish,
            size: SIZES.some(z => z[0] === more.size) ? more.size : DEFAULTS.size,
            boot: typeof more.boot === 'boolean' ? more.boot : DEFAULTS.boot
        };
    }
    const now = load();
    const touched = new Set();      // what was changed in this tab and not saved yet

    // Starts from what is saved right now, so another open tab's changes are kept
    function save() {
        const all = load();
        touched.forEach(key => { all[key] = now[key]; });
        touched.clear();
        const changed = keys => keys.some(key => all[key] !== DEFAULTS[key]);
        const keep = (name, keys, value) => changed(keys) ? store.set(name, value) : store.remove(name);
        const own = {};
        ['glow', 'finish', 'size', 'boot'].forEach(key => { if (changed([key])) own[key] = all[key]; });
        keep('pipBoyColors', ['hue', 'saturation', 'lightness'], JSON.stringify({ hue: all.hue, saturation: all.saturation, lightness: all.lightness }));
        keep('scanlineIntensity', ['scanlines'], all.scanlines);
        keep('animationsEnabled', ['motion'], all.motion);
        keep('rddSettings', ['glow', 'finish', 'size', 'boot'], JSON.stringify(own));
    }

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
    // The first lightness, from `start` up, that has this much contrast on the glass
    function readable(start, contrast) {
        const glass = luminance(now.hue, now.saturation / 2, 9);
        let l = start;
        while (l < 100 && (luminance(now.hue, now.saturation, l) + 0.05) / (glass + 0.05) < contrast) l++;
        return l;
    }

    function apply() {
        const set = (name, value) => root.style.setProperty(name, value);
        set('--hue', now.hue);
        set('--saturation', `${now.saturation}%`);
        set('--brightness', `${now.lightness}%`);
        set('--text-brightness', `${readable(now.lightness, 7)}%`);
        set('--dim-brightness', `${readable(20, 6.7)}%`);
        set('--glow', now.glow / 100);
        set('--scanlines', now.scanlines / 100);
        set('--text-size', now.size);
        if (now.finish === DEFAULTS.finish) delete root.dataset.finish; else root.dataset.finish = now.finish;
        root.dataset.size = now.size;
        root.dataset.motion = now.motion ? 'on' : 'off';
        // On a red screen, warnings turn yellow so they still stand out
        root.dataset.redScreen = now.saturation > 30 && (now.hue > 325 || now.hue < 28);
    }
    apply();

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

    return {
        now, store, canSave, defaultPaint, PRESETS, FINISHES, SIZES,
        change(values) {
            Object.assign(now, values);
            Object.keys(values).forEach(key => touched.add(key));
            apply();
            clearTimeout(timer);
            timer = setTimeout(() => { timer = null; save(); }, 150);
        },
        restore() { this.change(DEFAULTS); },
        reduced: () => reduced.matches,
        moving: () => now.motion && !reduced.matches
    };
})();
