/* SEMI TRUCK
   Puts the painted pieces of the cab behind the page's own boxes and keys, lays the words on the road sign, and lets
   the things in the cab sway when the little truck has arrived. css/theme-truck.css has the places and the pictures.
   Loaded and called by js/art.js, which also explains `art`. */
(() => {
    // The painted pieces. Which lies over which, and where, is in the stylesheet
    const PIECES = ['outside', 'post', 'sign', 'hood', 'dash', 'door', 'header', 'bulbs', 'topkeys', 'mirror', 'phone', 'plate', 'clipboard',
        'lampplate', 'gauges', 'brake', 'radio', 'wheel', 'hang', 'foot', 'figure', 'note', 'copykey', 'noteclip'];
    // The same for small windows, where the answer is one column and most pieces are part of the page's own boxes
    const SMALL = ['view', 'gantry', 'panel', 'swing', 'base', 'dancer', 'shelf'];
    // Corners of the painted sign and of the small one above it, in units of the sign's picture: left top, right top, right bottom, left bottom
    const FACE = { width: 944, height: 221, corners: [[458, 50], [1402, 72.65], [1402, 279.51], [458, 271]] };
    const TAB = { width: 309, height: 34, corners: [[466.26, 15.83], [775.71, 23.98], [775.71, 58.5], [466.26, 51]] };
    const PICTURE = 1970;       // width of the sign's picture
    const LONGEST = 874;        // how wide the date can be
    const $ = id => document.getElementById(id);

    let art, device, sign, cast, kept;

    // The matrix that lays a flat box of this size on four corners
    function lay(width, height, [a, b, c, d]) {
        const dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0];
        const dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
        const D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, h = (dx1 * sy - sx * dy1) / D;
        return `matrix3d(${[(b[0] - a[0] + g * b[0]) / width, (b[1] - a[1] + g * b[1]) / width, 0, g / width,
            (d[0] - a[0] + h * d[0]) / height, (d[1] - a[1] + h * d[1]) / height, 0, h / height, 0, 0, 1, 0, a[0], a[1], 0, 1].join()})`;
    }

    // How much room there is, and where the sign stands in it
    function fit() {
        const unit = sign.parentElement.querySelector('.cab-note').getBoundingClientRect().height / 316;
        const wide = device.clientWidth / (unit || 1), low = innerHeight / (unit || 1) < 809;       // a low window has no room under the plate either
        art.set(document.documentElement, 'data-cab', wide < 979 ? 'stack' : wide < 1269 ? 'small' : wide < 1438 || low ? 'snug' : 'wide');
        const at = sign.getBoundingClientRect(), page = device.getBoundingClientRect(), scale = at.width / PICTURE;
        if (!scale) return fitDate(0);      // a small window, or a page without its stylesheet
        const place = ({ width, height, corners }) => lay(width * scale, height * scale, corners.map(([x, y]) => [at.left - page.left + x * scale, at.top - page.top + y * scale]));
        art.set(device, '--face', place(FACE));
        art.set(device, '--tab', place(TAB));
        fitDate(scale);
        more();
    }

    // The date is as large as the sign allows, so only a long one is smaller
    function fitDate(scale = sign.getBoundingClientRect().width / PICTURE) {
        const date = $('delivery-date').querySelector('.rdd-date');
        art.set(device, '--fit', 1);
        if (date && !scale) {
            const words = document.createRange();
            words.selectNodeContents(date.parentElement);
            art.set(device, '--fit', Math.min(1, date.parentElement.clientWidth / (words.getBoundingClientRect().width + 2)).toFixed(4));
        }
        if (date && scale) art.set(device, '--fit', Math.min(1.007, LONGEST * scale / (date.offsetWidth - 10 * scale)).toFixed(4));
    }

    // The shadow of the date is a second set of letters behind it
    function shade() {
        const date = $('delivery-date').querySelector('.rdd-date');
        cast.replaceChildren(...date ? [Object.assign(document.createElement('span'), { className: 'rdd-date', textContent: date.textContent })] : []);
    }

    // An empty line in the message is a small gap on the note. The words stay the same, only wrapped
    function wrapLines() {
        [...$('message-text').childNodes].filter(node => node.nodeType === 3 && node.data.trim()).forEach(node => node.replaceWith(...node.data.split(/(\n\s*\n)/).filter(Boolean).map(text => {
            if (!text.trim()) return document.createTextNode(text);     // the empty line
            return Object.assign(document.createElement('span'), { className: 'cab-line', textContent: text });
        })));
    }
    const unwrapLines = () => $('message-text').querySelectorAll('.cab-line').forEach(line => line.replaceWith(...line.childNodes));

    // Is there more of the message below what the note shows
    function more() {
        const text = $('message-text');
        art.set(text, 'data-more', text.scrollHeight - text.scrollTop > text.clientHeight + 6 ? '' : null);
    }

    const quiet = () => art.set($('copy-dates'), 'data-note', /^RDD /.test($('copy-note').textContent) ? 'quiet' : 'shown');

    function follow(id, run) {
        const watcher = new MutationObserver(run);
        watcher.observe($(id), { childList: true, characterData: true, subtree: true });
        art.undo(() => watcher.disconnect());
        run();
    }

    let still;
    function sway() {
        clearTimeout(still);
        art.set(device, 'data-sway', null);
        void device.offsetWidth;        // starts it again
        art.set(device, 'data-sway', '');
        still = setTimeout(() => art.set(device, 'data-sway', null), 3000);
    }

    Art.style('truck', {
        enter(kit) {
            art = kit;
            device = document.querySelector('.device');
            const pieces = PIECES.map(name => art.add(device, 'i', `cab cab-${name}`));
            sign = pieces[PIECES.indexOf('sign')];
            SMALL.forEach(name => art.add(document.querySelector('.screen'), 'i', `cab cab-${name}`, document.querySelector('.order')));
            cast = art.add(device, 'div', 'cab-cast');
            art.undo(unwrapLines);
            follow('delivery-date', () => { shade(); fitDate(); });
            follow('message-text', () => { wrapLines(); more(); });
            art.on($('message-text'), 'scroll', more);
            follow('copy-note', quiet);
            art.on(document, 'animationend', event => { if (event.animationName === 'ride-truck') sway(); });
            art.undo(() => clearTimeout(still));
            art.watch(device, fit);
            // A larger window or a denser screen gets the larger pictures, and a phone its own
            kept = document.documentElement.dataset.color;
            art.on(window, 'resize', () => { if (TRUCK.color(Look.options(), Look.now.size) !== kept) Look.apply(); else fit(); });
            fit();
        },
        look() { kept = document.documentElement.dataset.color; fit(); },
        leave() { art = device = sign = cast = null; }
    });
})();
