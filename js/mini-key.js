/* THE KEY FOR THE MINI WINDOW
   The little device beside Check RDDs opens a small calculator in a window of its own, which stays on top of other programs (js/mini.js).
   Its entries start as the ones on this page. What draws its screen is only fetched once the pointer or the focus comes to the key. */
(() => {
    const key = $('mini-open');

    let fetched = null, mini = null;
    const ready = () => fetched ??= new Promise((done, fail) => {
        const el = Object.assign(document.createElement('script'), { src: `js/mini.js?v=${VERSION}` });
        el.onload = () => done(mini = MiniWindow);
        el.onerror = () => { el.remove(); fetched = null; fail(); };
        document.head.append(el);
    });
    const quietly = () => ready().catch(() => null);        // a later press tries again
    // Already here when the key is pressed: browsers only open the window right after a click
    addEventListener('load', () => (window.requestIdleCallback || setTimeout)(quietly));
    ['pointerenter', 'focus'].forEach(name => key.addEventListener(name, () => quietly().then(() => mini?.warm())));

    // The device on the key has the color last chosen, and its screen is dark while the real one is open
    function show() {
        const open = mini?.isOpen() || false;
        const color = mini?.color() || Look.store.object('rddMini').color;
        key.dataset.color = ['amber', 'blue', 'white'].includes(color) ? color : 'green';
        key.setAttribute('aria-pressed', open);
        key.dataset.tip = open ? 'Close mini window' : 'Mini window';
    }
    show();
    document.addEventListener('mini', show);

    // What is on this page goes along if it is new since the last time. Otherwise the mini window keeps its own
    let given = '';
    function entries() {
        const { pack, load, weight, distance, alaska } = App.readForm(), { type } = App.chosen();
        const all = { pack, load, weight, distance, alaska, type }, now = JSON.stringify(all);
        if (now === given) return null;
        given = now;
        return [pack, load, weight, distance].some(text => text.trim()) ? all : { type };
    }
    key.addEventListener('click', async () => {
        if (!await quietly()) return alert('The mini window could not be loaded. Check the connection and try again.');
        const before = given, went = await mini.toggle(mini.isOpen() ? null : entries());
        if (went !== 'blocked') return;
        given = before;
        alert('The browser blocked the mini window. Allow pop-ups for this page and try again.');
    });
})();
