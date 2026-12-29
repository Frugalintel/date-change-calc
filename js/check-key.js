/* CHECK RDDS: THE KEY
   Opens the panel with the key beside Settings, or when a file is dropped anywhere on the page.
   The panel's own files (check.css, check.js, check-panel.js) are fetched once the page is up and still, so they never slow its start. */
(() => {
    const key = $('check-open');

    const FILES = {
        look: () => Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `css/check.css?v=${VERSION}` }),
        rules: () => Object.assign(document.createElement('script'), { async: false, src: `js/check.js?v=${VERSION}` }),
        panel: () => Object.assign(document.createElement('script'), { async: false, src: `js/check-panel.js?v=${VERSION}` })
    };
    const fetched = {};
    const fetchFile = name => fetched[name] ??= new Promise((done, fail) => {
        const el = FILES[name]();
        el.onload = done;
        el.onerror = () => { el.remove(); delete fetched[name]; fail(); };
        // Before the themes' stylesheets, so that each look has the last word
        if (name === 'look') document.querySelector('link[href*="theme-"]').before(el); else document.head.append(el);
    });
    const ready = () => Promise.all([fetchFile('look'), fetchFile('rules').then(() => fetchFile('panel'))]).then(() => CheckPanel);

    const quietly = () => ready().catch(() => null);        // a later press tries again

    // Whatever was asked for happens as soon as the files are here
    async function use(run) {
        const panel = await quietly();
        if (panel) run(panel); else alert('The checker could not be loaded. Check the connection and try again.');
    }
    addEventListener('load', () => (window.requestIdleCallback || setTimeout)(quietly));

    key.addEventListener('click', () => use(panel => panel.open()));


    /* ---------- Dropping a file anywhere ---------- */

    // The browser says every moment that a file is still over the page, and not reliably when it leaves
    let over = 0;
    const holdsFile = event => [...event.dataTransfer?.types || []].includes('Files');
    ['dragenter', 'dragover'].forEach(type => addEventListener(type, event => {
        if (!holdsFile(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        if (!over) quietly().then(panel => { if (over) panel?.over(true); });
        clearTimeout(over);
        over = setTimeout(() => { over = 0; quietly().then(panel => panel?.over(false)); }, 700);
    }));
    addEventListener('drop', event => {
        if (!holdsFile(event)) return;
        event.preventDefault();
        clearTimeout(over);
        over = 0;
        const files = [...event.dataTransfer.files];        // the list is empty once the drop is over
        use(panel => panel.take(files));
    });
})();
