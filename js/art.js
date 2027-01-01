/* ART BOX STYLES
   Loads the files of the chosen style and runs its script. Loaded before look.js, which asks it what is ready.
   The list of styles is in themes.js. How to add one is at the top of css/theme-artbox.css.
   The Semi truck theme loads its files here too. It is written down as TRUCK in themes.js and works like one more style.

   A style's script calls Art.style('its id', { enter, date, look, leave }). All four are optional.
     enter(art)            the style was just put on. `art` is the kit described below
     date(answer, fresh)   the page has redrawn the answer, or has none (null). Runs after every change to the form,
                           and once after enter. `fresh` is true when a date was just worked out: the moment to animate.
                           The words of the trip are in place, and it drives off right after this, so measure here
     look()                the color, text size or motion setting changed while this style stayed on
     leave()               the style is coming off. Everything done through the kit is already undone

   The kit undoes its own work when the style comes off:
     art.add(parent, tag, className, before)   adds an element, hidden from screen readers and from print
     art.set(element, name, value)             sets a style property (left, --tall) or a data attribute (data-cut).
                                               null takes it off again
     art.on(target, type, run)                 listens for an event
     art.watch(element, run)                   runs when the element changes size
     art.undo(run)                             anything else that has to be put back
   and it answers questions:
     art.pictures(names, run)                  runs run(true) once these pictures of the chosen color are here and can be
                                               shown, or run(false) if one can't be. At once if that is already known
     art.foot()                                how high the agent button is, with its margins, where it stands under the message
     art.color()                               the chosen color, such as 'day'
     art.moving()                              false when motion is off, here or on the visitor's computer

   Never change the text of the page's own elements. Draw next to it and leave the real words
   where screen readers, printing and copying can find them.
   Never hide real words before the picture that stands in for them is here: ask art.pictures first.
   Never take off a whole style attribute. The page keeps values of its own there. */
const Art = (() => {
    const root = document.documentElement;
    const highContrast = matchMedia('(forced-colors: active)');
    const files = {};           // style id: 'loading', 'ready' or 'failed'
    const pictures = {};        // style id/color: 'loading', 'ready' or 'failed'
    const loaded = {};          // address of a picture: true, false if it can't be had, or a promise of either
    const sheets = {};          // address of a style's second stylesheet: true, false if it can't be had, or a promise of either
    const kept = {};            // address of a picture: the picture. The browser may drop one that nobody holds, and a look put on again would start without it
    const hooks = {};           // style id: what its script gave to Art.style
    let started = false;        // the page is built and its scripts have run
    let build, built = new Promise(done => { build = done; });      // the same, to wait for
    let on = null;              // { id, undo } for the style that is on now

    /* ---------- Files ---------- */

    // How long a new look is held back, in milliseconds. After that it is put on without its last pictures, or given up
    const PATIENCE = { pictures: 4000, files: 8000 };
    const cssOf = id => `${artStyle(id).css || `css/art/${id}.css`}?v=${VERSION}`;
    const jsOf = id => `${artStyle(id).js || `js/art/${id}.js`}?v=${VERSION}`;
    const scripted = id => artStyle(id).script || artStyle(id).js;
    // The same ?v= as in the style's css, or the browser would fetch each picture twice
    const pictureOf = (id, name) => `${artStyle(id).folder || `images/art/${id}`}/${name}.webp?v=${VERSION}`;
    const picturesOf = (id, color) => (artStyle(id).pictures?.(color) || []).map(name => pictureOf(id, name));
    // `fonts` and `letters` of a style may be functions of the color, for a style whose places have letters of their own
    const lettersOf = (id, list, color) => { const all = artStyle(id)[list] || []; return typeof all === 'function' ? all(color) : all; };
    // Stylesheets for one color only, after the one of the style: a style with several layouts loads the one that is worn
    const sheetsOf = (id, color) => (artStyle(id).sheets?.(color) || []).map(file => `${file}?v=${VERSION}`);
    const othersOf = (id, color) => (artStyle(id).others?.(color) || []).map(name => pictureOf(id, name));
    // On screen only: print and high contrast use the plain look in theme-artbox.css
    const LINK = { rel: 'stylesheet', media: 'screen' };
    const wait = time => new Promise(done => setTimeout(done, time));

    function failed(id) {
        files[id] = 'failed';
        document.querySelectorAll(`[data-art-file="${id}"]`).forEach(el => el.remove());
        if (artStyle(id).sheets) {      // they are gone too, so every color starts again
            for (const url in sheets) delete sheets[url];
            for (const key in pictures) if (key.startsWith(`${id}/`)) delete pictures[key];
        }
        if (root.dataset.art === id) Look.apply();
    }
    // One color is given up, and the page is plain while that one is chosen
    function plain(id, color) {
        for (const url of sheetsOf(id, color)) if (!document.querySelector(`link[href="${url}"]`)?.sheet) sheets[url] = false;
        pictures[`${id}/${color}`] = 'failed';
        if (root.dataset.art === id && root.dataset.color === color) Look.apply();
    }
    const fetchSheets = (id, color) => Promise.all(sheetsOf(id, color).map(url => sheets[url] ??= tag(id, 'link', { ...LINK, href: url }).then(() => true, () => false).then(ok => sheets[url] = ok))).then(all => all.every(Boolean));

    // Fetches a picture and gets it ready to paint. A second try covers a connection that dropped for a moment
    function load(url) {
        const decode = () => (kept[url] = Object.assign(new Image(), { src: url })).decode();
        return loaded[url] ??= decode().catch(() => wait(400).then(decode)).then(() => true, () => { delete kept[url]; return false; }).then(ok => loaded[url] = ok);
    }
    /* All the pictures of one color. If one can't be had, the color is given up and the page is plain, because
       words made for a picture may be hard to read without it. Late ones count too, after the page has changed.
       `others` are waited for as well, but the page can do without them */
    async function loadColor(id, color) {
        const needed = picturesOf(id, color).map(load);
        await Promise.all(othersOf(id, color).map(load));
        const all = await Promise.all(needed);
        for (const name of artStyle(id).later?.(color) || []) load(pictureOf(id, name));       // nothing waits for these
        if (all.every(Boolean)) return;
        plain(id, color);
    }

    // While the head is being read, the browser waits for tags written this way before it paints anything
    function writeFiles(id, color) {
        const mark = `data-art-file="${id}"`;
        // Never from a disk: the browser does not take a font it fetched early there
        const letters = location.protocol === 'file:' ? [] : lettersOf(id, 'letters', color);
        document.write(letters.map(url => `<link rel="preload" as="font" type="font/woff2" href="${url}" crossorigin>`).join('') + picturesOf(id, color).map(url => `<link rel="preload" as="image" href="${url}">`).join('')
            + `<link rel="${LINK.rel}" media="${LINK.media}" href="${cssOf(id)}" ${mark} onerror="Art.failed('${id}')">`
            + sheetsOf(id, color).map(url => { sheets[url] = true; return `<link rel="${LINK.rel}" media="${LINK.media}" href="${url}" ${mark} onerror="this.remove(); Art.plain('${id}', '${color}')">`; }).join('')
            + (scripted(id) ? `<script src="${jsOf(id)}" ${mark}${artStyle(id).js ? ` onerror="Art.failed('${id}')"` : ''}><\/script>` : ''));
        files[id] = 'ready';
        pictures[`${id}/${color}`] = 'ready';
        const loading = loadColor(id, color);
        if (artStyle(id).covered) cover(id, color, loading);
    }
    // The words can be typed over and pressed under the cover, so nobody has to wait for it
    async function cover(id, color, loading) {
        root.dataset.cover = '';
        const fonts = built.then(() => Promise.allSettled(lettersOf(id, 'fonts', color).map(font => document.fonts.load(font))));
        await Promise.race([Promise.all([loading, fonts]), wait(PATIENCE.pictures)]);
        if (on?.id === id) run(id, 'look');
        hold(id);
        delete root.dataset.cover;
    }
    /* On a slow line the page is shown before its last pictures are here, and the browser would draw them from top to bottom as they come.
       A style with `whole` goes without a late one, which leaves the plain color under it, until all of it is here */
    function hold(id) {
        const color = root.dataset.color;
        if (!artStyle(id).whole || !color || root.dataset.art !== id) return;      // the page went plain, without its files
        const { needed, others } = artStyle(id).wears(color);
        for (const [name, file] of Object.entries({ ...others, ...needed })) {
            const url = pictureOf(id, file), value = `--b-${name}`, picture = root.style.getPropertyValue(value);
            if (loaded[url] === true || !picture || picture === 'none') continue;
            root.style.setProperty(value, 'none');
            Promise.resolve(load(url)).then(ok => { if (ok && root.dataset.color === color && root.style.getPropertyValue(value) === 'none') root.style.setProperty(value, picture); });
        }
    }

    const tag = (id, name, values) => Promise.race([
        new Promise((done, fail) => {
            const el = Object.assign(document.createElement(name), values, { onload: done, onerror: fail });
            el.dataset.artFile = id;
            document.head.append(el);
        }),
        wait(PATIENCE.files).then(() => { throw new Error('too slow'); })
    ]);
    async function fetchFiles(id, color) {
        files[id] = 'loading';
        try {
            const css = tag(id, 'link', { ...LINK, href: cssOf(id) });
            fetchSheets(id, color);         // on its way too. fetchPictures waits for them
            await css;
            if (artStyle(id).js) await tag(id, 'script', { src: jsOf(id) });
        } catch { return failed(id); }
        // An Art Box style is complete without its script, so a missing one is not a failure
        if (artStyle(id).script) await tag(id, 'script', { src: jsOf(id) }).catch(() => {});
        files[id] = 'ready';
    }
    async function fetchPictures(id, color) {
        const key = `${id}/${color}`;
        pictures[key] = 'loading';
        const own = fetchSheets(id, color);         // the letters are named in it
        const fonts = own.then(() => Promise.allSettled(lettersOf(id, 'fonts', color).map(font => document.fonts.load(font))));
        await Promise.race([Promise.allSettled([loadColor(id, color), fonts]), wait(PATIENCE.pictures)]);
        if (!await own) plain(id, color);
        if (pictures[key] === 'loading') pictures[key] = 'ready';
    }

    // look.js asks this before it puts a style on. If the answer is no, `again` runs once the files are here
    function ready(id, color, again) {
        const key = `${id}/${color}`;
        if (highContrast.matches || files[id] === 'failed' || pictures[key] === 'failed') return true;
        if (!document.body && document.readyState === 'loading' && !files[id]) { writeFiles(id, color); return true; }
        if (files[id] === 'ready' && pictures[key] === 'ready') return true;
        if (!files[id]) fetchFiles(id, color).then(again);
        else if (files[id] === 'ready' && !pictures[key]) fetchPictures(id, color).then(again);
        return false;
    }
    // For Settings: is the chosen style still 'loading', has it 'failed', or neither
    function status() {
        const [id, color] = Look.theme().wears?.(Look.options(), Look.now.size) || [], states = [files[id], pictures[`${id}/${color}`]];
        return !id || highContrast.matches ? '' : states.includes('failed') ? 'failed' : states.includes('loading') ? 'loading' : '';
    }
    // Forgets what failed, so that choosing the style again tries again
    function retry() {
        [files, pictures].forEach(list => { for (const key in list) if (list[key] === 'failed') delete list[key]; });
        for (const list of [loaded, sheets]) for (const url in list) if (list[url] === false) delete list[url];
    }
    highContrast.addEventListener('change', () => Look.apply());


    /* ---------- Scripts ---------- */

    // A mistake in one style's script must never stop the calculator
    function run(id, name, ...values) {
        try { hooks[id]?.[name]?.(...values); } catch (error) { console.error(`${jsOf(id)}, ${name}:`, error); }
    }

    const attempt = go => { try { go(); } catch (error) { console.error('js/art, undo:', error); } };

    function kit(undo) {
        const given = new Map();        // element: the names of what art.set put on it
        undo.push(() => given.forEach((names, el) => names.forEach(name => put(el, name, null))));
        const put = (el, name, value) => {
            if (name.startsWith('data-')) value === null ? el.removeAttribute(name) : el.setAttribute(name, value);
            else value === null ? el.style.removeProperty(name) : el.style.setProperty(name, value);
            if (el.getAttribute('style') === '') el.removeAttribute('style');
        };
        return {
            add(parent, name = 'i', className = '', before = null) {
                const el = document.createElement(name);
                el.className = `art-bit ${className}`;
                el.setAttribute('aria-hidden', 'true');
                parent.insertBefore(el, before);
                undo.push(() => el.remove());
                return el;
            },
            set(el, name, value) {
                // The words of dates before this one are gone for good
                if (!given.has(el) && given.size > 150) given.forEach((names, old) => { if (!old.isConnected) given.delete(old); });
                if (!given.has(el)) given.set(el, new Set());
                given.get(el).add(name);
                put(el, name, value);
            },
            on(target, type, go, options) {
                target.addEventListener(type, go, options);
                undo.push(() => target.removeEventListener(type, go, options));
            },
            watch(element, go) {
                const observer = new ResizeObserver(go);
                observer.observe(element);
                undo.push(() => observer.disconnect());
            },
            undo: go => undo.push(go),
            pictures(names, go) {
                const { id } = on, all = names.map(name => load(pictureOf(id, `${root.dataset.color}/${name}`)));
                if (all.every(state => state === true)) return go(true);
                Promise.all(all).then(states => { if (undo === on?.undo) go(states.every(Boolean)); });
            },
            foot() {
                const button = document.getElementById('copy-agent'), text = document.getElementById('message-text'), { marginTop, marginBottom } = getComputedStyle(button);
                return button.offsetTop > text.offsetTop ? button.offsetHeight + parseFloat(marginTop) + parseFloat(marginBottom) : 0;
            },
            color: () => root.dataset.color,
            moving: () => Look.moving()
        };
    }

    function takeOff() {
        const { id, undo } = on;
        on = null;
        undo.reverse().forEach(attempt);       // one that goes wrong must not stop the others, or the change of theme
        run(id, 'leave');
    }

    function putOn(id) {
        on = { id, undo: [] };
        run(id, 'enter', kit(on.undo));
        run(id, 'date', App.answer(), false);
    }

    // look.js says which style the page now wears, if any
    function show(id) {
        if (!started) return;
        if (on && on.id !== id) takeOff();
        if (!id) return;
        if (!('cover' in root.dataset)) hold(id);
        if (on) run(id, 'look'); else putOn(id);
    }

    return {
        ready, show, failed, plain, status, retry,
        style(id, own) {
            const late = !hooks[id] && on?.id === id;       // a slow script, after its style was put on without it
            hooks[id] = own;
            if (late) putOn(id);
        },
        date: (answer, fresh) => { if (on) run(on.id, 'date', answer, fresh); },
        start: () => { started = true; show(root.dataset.art); build(); },
        usable: (id, color) => files[id] === 'ready' && pictures[`${id}/${color}`] === 'ready' && !highContrast.matches
    };
})();
