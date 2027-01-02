/* THEMES
   Each theme is a name, a look and its own list of options. Settings builds its controls from this list.

   To add a theme:
     1. Add an entry here.
     2. Give it a stylesheet whose rules start with [data-theme="its id"], and link it in index.html.
     3. If you like, add a picture for its card ([data-card] in styles.css) and its own
        start-up text (data-for in index.html). Without them it uses plain ones.

   Kinds of option:
     presets   one-click combinations that set several options at once
     slider    a number. Its starting value comes from the `css` variable,
               which has to be under :root in the stylesheet
     choice    pick one. The first, or the one named in `start`, is the default; the others put data-<data>="value" on the page.
               With `picture`, a function that names an image for each value, it shows small pictures.
               With `heading`, a function that names a heading for each value, the buttons stand in a
               column under each heading, small picture first. With `swatch`, each button shows a strip of colors.
               `hint` is a line of help under the buttons
     switch    on or off. On is the default; off puts data-<data>="off" on the page
     group     options tucked under a heading that opens and closes
   Any option can have `when(now)`, and then it only shows while that is true.

   Optional: finish(now, set, tools) works out extra CSS variables from the chosen values,
   `still` is the note Settings shows when motion is off and some options have nothing to move,
   `clock: true` runs finish again every few minutes, for a theme that follows the time of day,
   `ready(now, again, size)` holds the new look back until its files are here, and `wears(now, size)` names them (see art.js),
   `inView` names what has to be in sight after Calculate, next to the date, its notes and the trip,
   and with `inLow: true` that counts in very low windows too, where the keys are not pinned.
   "The trip" in styles.css says how to give the steps (pack, pickup, RDD) drawings and a drive of their own. */
// Raise it here, in index.html and in css/art/*.css together (see README.md)
const VERSION = '2.14.0';
const HUE = { type: 'slider', min: 0, max: 360, rainbow: true };
const PERCENT = { type: 'slider', min: 0, max: 100 };

// The Intake theme's time of day, from the visitor's own clock
const timeOfDay = (hour = new Date().getHours()) => hour < 5 ? 'night' : hour < 10 ? 'morning' : hour < 16 ? 'midday' : hour < 20 ? 'evening' : 'night';

/* The styles of the Art Box theme. Each has files of its own, which load only when it is chosen:
     css/art/<id>.css        its look
     js/art/<id>.js          only with script: true. Draws what CSS can't, such as cut out letters
     images/art/<id>/        its pictures, with small.webp for the button in Settings
   How to add one is at the top of css/theme-artbox.css. */
const ART_STYLES = [
    {
        id: 'paper',
        name: 'Cut paper',
        heading: "Kids' art",
        // The first is the default. `bar` is the color phones give the browser's own bar. The buttons show images/art/paper/day/small.webp
        // and so on. A color with a `swatch`, such as '#fff 0 40%, #248 40%', shows that strip of colors instead, and then all four need one
        colors: [
            { id: 'day', name: 'Day', bar: '#2a2829' },
            { id: 'sunset', name: 'Sunset', bar: '#2f2034' },
            { id: 'night', name: 'Night', bar: '#171a2c' },
            { id: 'snow', name: 'Snow', bar: '#22344a' }
        ],
        script: true,
        // Waited for before the page changes to this style, so nothing pops in late. The first is fetched first. If one of these
        // pictures can't be had, the page is plain, so list what the page can't do without and leave out what is seldom seen
        fonts: ['400 1em "Londrina Solid"', '400 1em "Andika"', '700 1em "Andika"'],
        pictures: color => ['letters-big', 'letters-small', 'sky', 'land', 'head', 'entry', 'message', 'grass', 'keys', 'copy', 'trip', 'dashes'].map(name => `${color}/${name}`)
    },
    {
        id: 'chalk',
        name: 'Sidewalk chalk',
        heading: "Kids' art",
        colors: [
            { id: 'shade', name: 'Shade', bar: '#4d6a2c' },
            { id: 'golden', name: 'Golden hour', bar: '#7d6430' },
            { id: 'rain', name: 'After rain', bar: '#1f4a30' },
            { id: 'streetlight', name: 'Streetlight', bar: '#10131f' }
        ],
        script: true,
        fonts: ['400 1em "Darumadrop One"', ...['Mali', 'Chalk Figures'].flatMap(font => [`600 1em "${font}"`, `700 1em "${font}"`])],
        pictures: color => ['letters-big', 'letters-small', 'ground', 'drawn', 'trip', 'line', 'things', ...(color === 'streetlight' ? [] : ['message'])].map(name => `${color}/${name}`)
    },
    {
        id: 'paint',
        name: 'Paint project',
        heading: "Kids' art",
        colors: [
            { id: 'primary', name: 'Primary', bar: '#c39b6b' },
            { id: 'garden', name: 'Garden', bar: '#e3b3ad' },
            { id: 'ocean', name: 'Ocean', bar: '#e2cda4' },
            { id: 'night', name: 'Black paper', bar: '#34323c' }
        ],
        script: true,
        fonts: ['400 1em "Caveat Brush"', '400 1em "Andika"', '700 1em "Andika"'],
        // Letters, boxes and the trip, and the four large sheets, so that the page doesn't change under the reader's eyes. The rest can come late
        pictures: color => ['letters-big', 'letters-small', 'well', 'tags', 'trip', 'road', 'table', 'entry', 'easel', 'msg'].map(name => `${color}/${name}`)
    },
    {
        id: 'table',
        name: 'Art table',
        heading: "Kids' art",
        colors: [
            { id: 'teal', name: 'Teal table', bar: '#2f7577' },
            { id: 'oak', name: 'Oak desk', bar: '#a86f38' },
            { id: 'picnic', name: 'Picnic', bar: '#b0483f' },
            { id: 'lamp', name: 'Lamplight', bar: '#22140e' }
        ],
        script: true,
        fonts: ['400 1em "Londrina Solid"', '900 1em "Londrina Heavy"', '500 1em "Mali Table"', '700 1em "Mali Table"'],
        // The box, its papers and the tray can come later: there is a plain color under each
        pictures: color => ['letters', 'ground', 'sheet', 'board', 'crayons', 'trip-truck', 'trip-box', 'trip-load', 'trip-house', 'trip-road', 'trip-wheel'].map(name => `${color}/${name}`)
    },
    {
        id: 'watercolor',
        name: 'Watercolor',
        heading: 'Studio art',
        colors: [
            { id: 'morning', name: 'Morning', bar: '#caa67b' },
            { id: 'autumn', name: 'Autumn', bar: '#7a5031' },
            { id: 'storm', name: 'Storm', bar: '#565c61' },
            { id: 'moonlight', name: 'Moonlight', bar: '#232a37' }
        ],
        script: true,
        fonts: ['400 1em "Kaushan Script"', ...[500, 700, 800].map(weight => `${weight} 1em "Alegreya Sans"`)],
        // Strokes and paper can come later: there is a plain color under each
        pictures: color => ['date', 'sky', 'land', 'trip-truck', 'trip-box', 'trip-load', 'trip-house', 'trip-carton', 'trip-trail', ...(color === 'storm' ? ['head'] : [])].map(name => `${color}/${name}`)
    },
    {
        id: 'comic',
        name: 'Newspaper comic',
        heading: 'Studio art',
        colors: [
            { id: 'sunday', name: 'Sunday color', bar: '#f1e7cf' },
            { id: 'daily', name: 'Daily', bar: '#dfdcd2' },
            { id: 'noir', name: 'Noir', bar: '#0f0d0d' },
            { id: 'vintage', name: 'Vintage', bar: '#e4cd9d' }
        ],
        script: true,
        fonts: ['700 1em "Comic Neue"', '400 1em "Comic Title"'],
        pictures: color => ['street', 'mover', 'pack', 'load', 'weight', 'road', 'alaska', 'box0', 'box1', 'box2', 'boxopen', 'truck', 'trip-truck', 'trip-box', 'trip-load', 'trip-speed', 'trip-house', 'trip-land'].map(name => `${color}/${name}`)
    },
    {
        id: 'blueprint',
        name: 'Blueprint',
        heading: 'Studio art',
        colors: [
            { id: 'blueprint', name: 'Blueprint', bar: '#123c6d' },
            { id: 'whiteprint', name: 'White print', bar: '#dfe2f1' },
            { id: 'vellum', name: 'Vellum', bar: '#e6d5ab' },
            { id: 'sepia', name: 'Sepia', bar: '#2c1710' }
        ],
        script: true,
        fonts: ['400 1em "National Park"', '600 1em "National Park"'],
        pictures: color => ['sheet', 'board', 'slip', 'cell', 'ink', 'truck', 'house', 'copy', 'calc', 'letters-big', 'letters-small'].map(name => `${color}/${name}`)
    },
    {
        id: 'glass',
        name: 'Leaded glass',
        heading: 'Studio art',
        colors: [
            { id: 'noon', name: 'Noon', bar: '#4a2a15' },
            { id: 'sunrise', name: 'Sunrise', bar: '#4f2b1c' },
            { id: 'sunset', name: 'Sunset', bar: '#2e130b' },
            { id: 'moonlight', name: 'Moonlight', bar: '#281810' }
        ],
        script: true,
        fonts: ['500 1em "Alegreya Sans"', '700 1em "Alegreya Sans"', '800 1em "Alegreya Sans"'],
        // Phones have a tall picture instead of the wide one (the same width as in css/art/glass.css)
        pictures: color => [globalThis.matchMedia?.('(max-width: 37.49rem)').matches ? 'tall' : 'landscape', 'letters-big', 'letters-small', 'rail-top', 'field', 'opal', 'pale', 'tag', 'sill', 'ground', 'strip', 'accent', 'bar', 'post', 'trip', 'road'].map(name => `${color}/${name}`)
    }
];
// For the Semi truck and Boring themes: phones, upright and on their side, and small windows. They have a layout and pictures of their own (the same sizes as in css/theme-truck.css and css/boring)
const TRUCK_SMALL = { phone: '(max-width: 37.49rem)', low: '(max-width: 59.99rem) and (max-height: 30rem)' };
/* The Semi truck theme. Its files load only when it is chosen, by the same code as the Art Box styles (art.js).
   One of the keys below, such as 'coast.dice.hula.amber.2x.wide', says which pictures the page wears. */
const TRUCK = {
    id: 'truck',
    css: 'css/theme-truck.css',
    js: 'js/truck.js',
    folder: 'images/truck',
    covered: true,              // the page stays covered until its pictures are here, then all of it shows at once
    fonts: ['700 1em "Cab Sans"', '800 1em "Cab Sans"', '900 1em "Cab Sans"'],
    // The light in the cab goes with the scenery. `bar` is the color of the sky at the top
    scenery: {
        coast: { light: 'sunset', bar: '#2f3f74' },
        rockies: { light: 'morning', bar: '#4a7db4' },
        plains: { light: 'golden', bar: '#3f8296' },
        newengland: { light: 'mist', bar: '#8a86ae' },
        keys: { light: 'noon', bar: '#2674bf' },
        desert: { light: 'night', bar: '#10143a' }
    },
    sharp: false,
    // Pictures come in two sizes. The large ones are for large windows and dense screens, and once here they stay
    color(now, size = 1) {
        const scale = Math.max(Math.min(innerWidth / 1440, innerHeight / 810), .775) * size, room = Object.keys(TRUCK_SMALL).find(name => matchMedia(TRUCK_SMALL[name]).matches);
        if (room) return [now.scenery, now.hang, now.dash, now.lamps, '2x', room].join('.');
        this.sharp ||= scale * devicePixelRatio > 1.05;
        return [now.scenery, now.hang, now.dash, now.lamps, this.sharp ? '2x' : '1x', innerWidth < 979 * scale ? 'stack' : 'wide'].join('.');
    },
    /* Every picture the page wears, as name: file. A stylesheet has them as var(--t-name).
       `needed` are the ones with words on them: without one of these the page is plain. The page waits for the others too, but does without */
    wears(color) {
        const [scenery, hang, dash, lamps, size, room] = color.split('.');
        const cab = `cab/${this.scenery[scenery].light}`, view = `scene/${scenery}`, end = size === '2x' ? '' : '-1', lit = lamps !== 'off';
        const all = (folder, names) => Object.fromEntries(names.map(name => [name, `${folder}/${name}${end}`]));
        const foot = { hula: 'hulafoot', dog: 'dogbody', cactus: 'pot' }[dash], figure = { hula: 'hula', dog: 'doghead', cactus: 'cactus' }[dash];
        if (room in TRUCK_SMALL) {
            const own = `phone/${this.scenery[scenery].light}`, small = names => Object.fromEntries(names.map(name => [name, `${own}/${name}`]));
            return {
                needed: {
                    scene: room === 'phone' ? `phone/scene/${scenery}` : `${view}/outside-1`,
                    ...small(['roof', 'wall', 'board', 'plate', 'sign', 'tab', 'wood', 'radio', 'note', 'deck', 'key', 'amber', 'dark', 'top', 'slot', 'slot-on', 'well']),
                    'key-lit': 'phone/key-lit'
                },
                others: {
                    ...small(['lip', 'ledge', 'gantry', 'boardclip', 'noteclip', 'keywell', 'pick', 'rule', 'lever-off', 'lever-on', 'amber-off', 'need', 'need-done', 'dot', 'dot-on', 'arrow', 'slip']),
                    ...all('steps', ['box', 'load', 'truck', 'house']),
                    bulbs: `${own}/bulbs-${lamps}`,
                    ...hang !== 'none' && { hang: `${own}/hang-${hang}` },
                    ...hang !== 'none' && lit && { 'rim-hang': `${own}/rim-${hang}-${lamps}` },
                    ...foot && { foot: `${cab}/${foot}${end}`, figure: `${cab}/${figure}${end}` }
                },
                soon: { 'well-bad': 'phone/well-bad', warnbead: `${cab}/warnbead` }
            };
        }
        return {
            needed: {
                ...all(view, ['outside']),
                ...all(cab, ['header', 'sign', 'clipboard', 'plate', 'dash', 'lampplate', 'radio', 'keys-off', 'note', 'copykey', 'topkeys']),
                ...all('steps', ['keys-on'])
            },
            others: {
                ...all(cab, ['post', 'hood', 'door', 'mirror', 'cb', 'gauges', 'brake', 'wheel', 'noteclip', 'lamps-on', 'lamps-off', 'lamps-warn', 'lever-off', 'lever-on']),
                ...all(cab, ['arrow', 'need', 'need-done', 'dot', 'dot-on', 'copykey-off']),        // before there is a date
                ...all('steps', ['box', 'load', 'truck', 'house', 'lit-5', 'lit-16', 'cream']),
                ...room === 'stack' && { wall: `phone/${this.scenery[scenery].light}/wall`, wood: `phone/${this.scenery[scenery].light}/wood` },       // over and under the picture
                glass: `${view}/mirror${end}`,
                bulbs: `${cab}/bulbs-${lamps}${end}`,
                ...lit && { glow: `${cab}/glow-${lamps}-1`, 'rim-clipboard': `${cab}/rim-clipboard-${lamps}${end}` },
                ...hang !== 'none' && { hang: `${cab}/${hang}${end}` },
                ...hang !== 'none' && lit && { 'rim-hang': `${cab}/rim-${hang}-${lamps}${end}` },
                ...foot && { foot: `${cab}/${foot}${end}`, figure: `${cab}/${figure}${end}` }
            },
            // Wrong boxes, Undo and notes. Nobody waits for these: there is a plain color under each
            soon: { ...all(cab, ['warnbead', 'sign-key', 'slip']), ...all('steps', ['bad-date', 'bad-weight', 'bad-distance', 'bad-numbers', 'slip-key']) }
        };
    },
    pictures(color) { return Object.values(this.wears(color).needed); },
    others(color) { return Object.values(this.wears(color).others); },
    /* What Settings, the calendar and Check RDDs are made of. Fetched when the page is there, so that they open complete */
    panels(color) {
        const [scenery, , , , size] = color.split('.'), { light } = this.scenery[scenery], end = size === '2x' ? '' : '-1';
        const all = (folder, end, names) => Object.fromEntries(names.map(name => [name, `${folder}/${name}${end}`]));
        return {
            ...all(`panel/${light === 'night' ? 'night' : 'day'}`, end, ['calendar', 'settings', 'check', 'latch', 'day-on', 'day-today', 'day-pair', 'day-off']),
            ...all(`phone/${light}`, '', ['dark', 'key', 'amber', 'well']), 'key-lit': 'phone/key-lit'
        };
    },
    later(color) { return Object.values({ ...this.wears(color).soon, ...this.panels(color) }); }
};

/* The styles of the Boring theme. Their files load only when one is chosen, by the same code as the Art Box styles (art.js).
   TO ADD ONE:
     1. An entry here with the same names: id, name, css, js, folder, fonts, options, bar, color and wears. The rest is in BORING.
        Its options stand here too, each with a key and a data name that no other style uses, and small pictures: key, name, choices and, if it is not the first, the one it starts with.
        Settings shows it as one more choice of style by itself, with small/style-<id>.webp from its folder.
     2. css/boring/<id>.css. Start every rule with [data-theme="boring"][data-art="<id>"]. It has its own layout, nothing is shared.
     3. js/boring/<id>.js, which calls Art.style('<id>', ...). js/art.js explains what it can do.
     4. images/boring/<id>/. wears(color) names the pictures the page wears, as name: file. A stylesheet has them as var(--b-name).
        `needed` are the ones the words lie on: without one of these the page is plain. The page waits for `others` too,
        but does without. Nobody waits for `soon`.
        May have: letters, font files to fetch before the pictures, whole: true, a picture that is late shows only once all of it is here,
        small(key, id, now), the name of a small picture that depends on another choice, note(key), a line under a row of Settings,
        and sheets(color), stylesheets for that color only, loaded after css. */
const BORING = {
    covered: true,              // the page stays covered until its pictures are here, then all of it shows at once
    pictures(color) { return Object.values(this.wears(color).needed); },
    others(color) { return Object.values(this.wears(color).others); },
    later(color) { return Object.values(this.wears(color).soon); }
};
const BORING_STYLES = [
    {
        ...BORING,
        id: 'machine',
        name: 'Beige machine',
        css: 'css/boring/machine.css',
        js: 'js/boring/machine.js',
        folder: 'images/boring/machine',
        fonts: ['500 1em "Desk Sans"', '600 1em "Desk Sans"', '700 1em "Desk Sans"', '500 1em "Desk Slip"', '600 1em "Desk Slip"', '700 1em "Desk Slip"', '700 1em "Desk Date"', '400 1em "Desk Type"'],
        options: [
            ['plastic', 'Plastic', [['putty', 'Putty'], ['avocado', 'Avocado'], ['brown', 'Brown'], ['gray', 'Gray']]],
            ['age', 'Age', [['new', 'New'], ['used', 'Used'], ['old', 'Old']], 'used'],
            ['desk', 'Desk', [['wood', 'Wood'], ['lino', 'Linoleum'], ['steel', 'Steel']]],
            ['light', 'Light', [['afternoon', 'Afternoon'], ['office', 'Office'], ['evening', 'Evening']]],
            ['sticker', 'Sticker', [['asset', 'Asset tag'], ['inspect', 'Inspection tag'], ['name', 'Name tape'], ['none', 'None']]]
        ],
        // The color of the desk at the top of the window
        bar: ({ desk, light }) => ({ wood: { afternoon: '#7d553c', office: '#8b6549', evening: '#3e2618' }, lino: { afternoon: '#6f7c66', office: '#8a957f', evening: '#363c30' }, steel: { afternoon: '#787a75', office: '#93968f', evening: '#3a3a37' } })[desk][light],
        sharp: false,
        /* Pictures come in two sizes. The large ones are for large windows and dense screens, and once here they stay.
           The last word says the layout: 'phone' has pictures of its own (the same windows as in part 9 of css/boring/machine.css) */
        color(now, size = 1) {
            const own = ['plastic', 'age', 'desk', 'light', 'sticker'].map(key => now[key]);
            if (Object.values(TRUCK_SMALL).some(small => matchMedia(small).matches)) return [...own, '2x', 'phone'].join('.');
            this.sharp ||= (innerWidth < 960 ? innerWidth / 860 : Math.min(innerWidth / 1440, innerHeight / 810)) * devicePixelRatio > 1.05;
            return [...own, this.sharp ? '2x' : '1x', 'desk'].join('.');
        },
        wears(color) {
            const [plastic, age, desk, light, sticker, size, room] = color.split('.'), end = size === '2x' ? '' : '-1', plastics = age === 'used' ? plastic : `${plastic}-${age}`;
            const all = files => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, `scene/${file}${end}`]));
            // What Settings, the calendar and Check RDDs are made of. Nobody waits for it, only while Settings is open, so that its folder and keys change together with the page
            const panels = Object.fromEntries([...['folder', 'calendar', 'printout', 'memo'].map(name => [name, `panel/${name}-${light}${end}`]),
                ...['key-cream', 'keydown-cream', 'key-tan', 'keydown-tan', 'key-tobacco', 'keydown-tobacco', 'keydown-brown'].map(name => [name, `phone/${name}-${light}${end}`])]);
            // The yellow slip for notes is in `panels` too. The red tab and the red pencil are for a wrong box
            const reds = { redtab: `panel/redtab-${light}${end}`, redpencil: `panel/redpencil${end}` };
            const waited = document.getElementById('settings')?.open ? panels : {};
            // Phones: frames that grow with their words, from images/boring/machine/phone
            const piece = names => Object.fromEntries(names.split(' ').map(name => [name, `phone/${name}-${light}`]));
            if (room === 'phone') return {
                needed: { case: `phone/case-${plastic}-${age}-${light}`, tray: `phone/tray-${plastic}-${age}-${light}`, roll: `phone/roll-${plastic}-${age}-${light}`,
                    ...piece('slip well win plate sheet key-cream keydown-cream key-tan keydown-tan key-tobacco keydown-tobacco key-brown keydown-brown') },
                others: { ...waited, desk: `phone/desk-${desk}-${light}`, ...piece('label screw switch-off switch-on'), ...light !== 'office' && piece('shade'),
                    ...sticker !== 'none' && { sticker: `scene/sticker-${sticker}-${light}` }, ...Object.fromEntries({ new: [], used: [1, 3], old: [1, 2, 3, 4] }[age].map(i => [`scuff-${i}`, `phone/scuff-${i}`])) },
                soon: { ...panels, ...reds }
            };
            return {
                needed: all({ machine: `machine-${plastics}-${light}`, tray: `tray-${plastics}-${light}`, sheet: `sheet-${light}`, slip: `slip-${light}`, down: `down-${light}` }),
                others: { ...waited, grain: 'scene/grain', ...all({
                    desk: `desk-${desk}-${light}`, copydown: `copydown-${light}`,
                    ...sticker !== 'none' && { sticker: `sticker-${sticker}-${light}` }
                }) },
                soon: { ...panels, ...reds }
            };
        }
    },
    {
        ...BORING,
        id: 'box',
        name: 'Cardboard box',
        css: 'css/boring/box.css',
        js: 'js/boring/box.js',
        folder: 'images/boring/box',
        fonts: ['650 1em "Box Sans"', '500 1em "Box Type"'],
        letters: ['Fonts/Boring/Archivo.woff2', 'Fonts/Boring/IBMPlexMono-500.woff2'],      // fetched before the pictures, so that the words are there first on a slow line
        whole: true,                // a late picture shows once all of it is here, not half drawn
        options: [
            ['floor', 'Floor', [['wood', 'Wood'], ['carpet', 'Carpet'], ['tile', 'Tile'], ['lino', 'Linoleum']]],
            ['wear', 'Box', [['used', 'Used'], ['new', 'New'], ['beat', 'Beat up']]],
            ['tape', 'Tape', [['brown', 'Brown'], ['clear', 'Clear'], ['fragile', 'Fragile']]],
            ['marker', 'Marker', [['none', 'None'], ['kitchen', 'Kitchen'], ['garage', 'Garage'], ['misc', 'Misc.']]],
            ['sun', 'Light', [['afternoon', 'Afternoon'], ['overcast', 'Overcast'], ['evening', 'Evening']]],
            ['tag', 'Sticker', [['orange', 'Orange'], ['yellow', 'Yellow'], ['green', 'Green'], ['pink', 'Pink']]]
        ],
        // The color of the wall at the top of the window
        bar: ({ sun }) => ({ afternoon: '#caba9c', overcast: '#c3c1b8', evening: '#6d5438' })[sun],
        sharp: false,
        // Two sizes of each picture and a layout of its own for phones and other small windows, as with the beige machine above
        color(now, size = 1) {
            const own = ['floor', 'wear', 'tape', 'marker', 'sun', 'tag'].map(key => now[key]);
            if (Object.values(TRUCK_SMALL).some(small => matchMedia(small).matches)) return [...own, '2x', 'phone'].join('.');
            this.sharp ||= (innerWidth < 960 ? innerWidth / 860 : Math.min(innerWidth / 1440, innerHeight / 810)) * devicePixelRatio > 1.05;
            return [...own, this.sharp ? '2x' : '1x', 'desk'].join('.');
        },
        wears(color) {
            const [floor, wear, tape, marker, sun, tag, size, room] = color.split('.'), end = size === '2x' ? '' : '-1';
            const all = files => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, `scene/${file}${end}`]));
            // Phones: frames that grow with their words, from images/boring/box/phone. They come in the large size only
            const piece = names => Object.fromEntries(names.split(' ').map(name => [name, `phone/${name}-${sun}`]));
            /* What Settings, the calendar, Check RDDs and the wording are made of: packing paper, a clipboard with its clip (`slim` is the one
               for narrow windows, without a clip), masking tape and torn pieces that lie on them (`cut`).
               Nobody waits for it, only while Settings is open, so that it changes together with the page */
            const panels = { ...Object.fromEntries(['settings', 'calendar', 'note', ...room === 'phone' ? [] : ['check', 'clip'], ...innerWidth < 960 ? ['slim'] : [],
                'cut1', 'cut1down', 'cut2', 'cut2down', 'cut3', 'cut3down', 'cutnavy', 'cutnavydown'].map(name => [name, `panel/${name}-${sun}${end}`])) };
            const waited = document.getElementById('settings')?.open ? panels : {};
            const wrong = { wrong: `panel/wrong${end}` };       // the ring around a wrong entry
            if (room === 'phone') return {
                needed: { box: `phone/box-${wear}-${sun}`,
                    ...piece('kraft field1 field2 calc calcdown clear cleardown copy copydown key1 key1down key2 key2down key3 key3down wide1 wide1down wide2 wide2down cal1 cal1down cal2 cal2down label slip') },
                others: { ...waited, room: `phone/room-${floor}-${sun}`, tape: `phone/tape-${tape}-${sun}`, tag: `scene/tag-${tag}-${sun}`, ...marker !== 'none' && { name: `scene/name-${marker}` },
                    ...piece('pouch switch-off switch-on'), strip: `phone/bar-${sun}`, marks: 'phone/marks', ring: 'phone/ring', frame: 'phone/frame', line: 'phone/line', grain: 'scene/grain' },
                soon: { ...panels, ...wrong, pen: `phone/pen-${sun}` }
            };
            return {
                needed: all({ box: `box-${wear}-${sun}`, up: `up-${sun}`, label: `label-${sun}`, slip: `slip-${sun}` }),
                others: { ...waited, grain: 'scene/grain', ...all({ wall: `wall-${sun}`, floor: `floor-${floor}-${sun}`, tape: `tape-${tape}-${sun}`, tag: `tag-${tag}-${sun}`, ...marker !== 'none' && { name: `name-${marker}` } }) },
                soon: { ...panels, ...wrong, ...piece('key2 key2down') }
            };
        }
    },
    {
        ...BORING,
        id: 'fridge',
        name: 'Break\u00a0room fridge',
        css: 'css/boring/fridge.css',
        js: 'js/boring/fridge.js',
        folder: 'images/boring/fridge',
        fonts: ['400 1em "Board Hand"', '650 1em "Fridge Sans"', '800 1em "Fridge Narrow"'],
        letters: ['Fonts/Boring/BoardHand.woff2', 'Fonts/Boring/SofiaSans.woff2', 'Fonts/Boring/SofiaSansExtraCondensed.woff2'],
        whole: true,
        options: [
            ['door', 'Fridge', [['white', 'White'], ['almond', 'Almond'], ['avocado', 'Avocado'], ['black', 'Black']]],
            ['magnets', 'Magnets', [['caps', 'Bottle caps'], ['office', 'Office'], ['fruit', 'Fruit']]],
            ['ink', 'Marker', [['red', 'Red'], ['green', 'Green'], ['purple', 'Purple']]],
            ['paper', 'Paper', [['party', 'Party'], ['potluck', 'Potluck'], ['cleaning', 'Cleaning'], ['none', 'None']]],
            ['memo', 'Note', [['yellow', 'Yellow'], ['pink', 'Pink'], ['blue', 'Blue'], ['none', 'None']]],
            ['hour', 'Light', [['morning', 'Morning'], ['office', 'Office'], ['evening', 'Evening']]]
        ],
        // The color of the freezer door at the top of the window
        bar: ({ door, hour }) => ({ white: { morning: '#e7e3d2', office: '#d7dacf', evening: '#ccc1ab' }, almond: { morning: '#eed6a6', office: '#decda4', evening: '#d3b484' }, avocado: { morning: '#7e7b41', office: '#737540', evening: '#67602e' }, black: { morning: '#42413f', office: '#3d3f40', evening: '#2e2c2a' } })[door][hour],
        sharp: false,
        // Two sizes of each picture, as above. 'large' is a large window on an ordinary screen: the panels don't grow with it, so they keep the small ones. The last word says the layout, and which pictures go on around the scene: 'wide' at the sides, 'tall' above and below
        color(now, size = 1) {
            const own = ['door', 'magnets', 'ink', 'paper', 'memo', 'hour'].map(key => now[key]);
            if (Object.values(TRUCK_SMALL).some(small => matchMedia(small).matches)) return [...own, '2x', 'phone'].join('.');
            const unit = innerWidth < 960 ? innerWidth / 920 : Math.min(innerWidth / 1440, Math.max(innerHeight / 810, .74));
            this.sharp ||= unit * devicePixelRatio > 1.05;
            return [...own, !this.sharp ? '1x' : devicePixelRatio > 1.1 ? '2x' : 'large', innerWidth < 960 ? 'stack' : innerWidth / unit > 1442 ? 'wide' : innerHeight / unit > 930 ? 'tall' : 'desk'].join('.');
        },
        wears(color) {
            const [door, magnets, ink, paper, memo, hour, size, room] = color.split('.'), end = size === '1x' ? '-1' : '';
            const all = (files, last = end) => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, `${file}${last}`]));
            // What is written on the board, and what fingers do to it (js/boring/fridge.js)
            const board = all({ labels: 'board/labels', fields: 'board/fields', focus: 'board/focus', rings: 'board/rings', calc: `board/calc-${ink}`, marks: 'board/marks' });
            /* What Settings, the calendar and Check RDDs are made of, and the strips for notes and warnings.
               Nobody waits for it, only while Settings is open, so that it changes together with the page */
            const panels = all({ ...Object.fromEntries(['settings', 'calendar', 'check', 'note', 'warn', 'key1', 'key1down', 'key2', 'key2down', 'key3', 'key3down'].map(name => [name, `panel/${name}-${hour}`])), field1: 'phone/field1' }, size === '2x' ? '' : '-1');
            const waited = document.getElementById('settings')?.open ? panels : {};
            const signs = all({ wrong: 'panel/wrong', wrongshort: 'panel/wrong-short', day: 'panel/day' });     // drawn around a wrong entry and around the chosen day
            // Phones: frames that grow with their words. `door` is the edge of the fridge with its handles, `strip` the door below in the bar at the foot of the window
            const plate = door === 'almond' ? 'almond-' : '', piece = names => Object.fromEntries(names.split(' ').map(name => [name, `phone/${name}-${hour}`]));
            if (room === 'phone') return {
                needed: { mag: `scene/mag-${magnets}-${hour}`, ...piece('board sheet msg two copy copydown reply replydown edit editdown') },
                others: { ...waited, door: `phone/door-${door}-${hour}`, enamel: `phone/enamel-${door}-${hour}`, strip: `phone/bar-${door}-${hour}`, tray: `phone/tray-${ink}-${hour}`, ...piece('pin pin2'),
                    plate: `phone/plate-${plate}${hour}`, spec: `phone/spec-${plate}${hour}`, fields: 'phone/field1', field2: 'phone/field2', field3: 'phone/field3',
                    focus: board.focus, rings: board.rings, calc: board.calc, marks: board.marks, veil: `board/veil-${hour}`, grain: 'scene/grain',
                    ...paper !== 'none' && { paper: `scene/paper-${paper}-${hour}` }, ...memo !== 'none' && { memo: `scene/memo-${memo}-${hour}` } },
                soon: { ...panels, ...signs }
            };
            return {
                needed: all({ base: `scene/base-${door}-${hour}`, sheet: `scene/sheet-${hour}`, msg: `scene/msg-${hour}`, keys: `scene/keys-${hour}`, mag: `scene/mag-${magnets}-${hour}` }),
                others: { ...waited, ...board, veil: `board/veil-${hour}`, grain: 'scene/grain', ...all({ pin: `scene/pin-${hour}`, pen: `scene/pen-${ink}-${hour}`,
                    ...paper !== 'none' && { paper: `scene/paper-${paper}-${hour}` }, ...memo !== 'none' && { memo: `scene/memo-${memo}-${hour}` },
                    ...room === 'wide' && { left: `scene/left-${hour}`, right: `scene/right-${hour}` },
                    ...room === 'tall' && { up: `scene/up-${door}-${hour}` }, ...['tall', 'stack'].includes(room) && { down: `scene/down-${door}-${hour}` } }) },
                soon: { ...panels, ...signs }
            };
        }
    },
    {
        ...BORING,
        id: 'coffee',
        name: 'Coffee maker',
        css: 'css/boring/coffee.css',
        js: 'js/boring/coffee.js',
        folder: 'images/boring/coffee',
        fonts: ['650 1em "Coffee Sans"', '650 1em "Coffee Semi"', '900 1em "Coffee Date"', '500 1em "Coffee Card"', '700 1em "Coffee Readout"', '700 1em "Coffee Stroke"', '700 1em "Coffee Line"'],
        letters: ['Fonts/Boring/SofiaSans.woff2', 'Fonts/Boring/SofiaSansSemiCondensed.woff2', 'Fonts/Boring/SofiaSansDate.woff2', 'Fonts/Boring/ReadoutSeven.woff2', 'Fonts/Boring/PublicSans-500.woff2'],
        whole: true,
        options: [
            ['metal', 'Machine', [['silver', 'Silver'], ['black', 'Black'], ['cream', 'Cream'], ['brown', 'Brown']]],
            ['glow', 'Screen', [['green', 'Green'], ['amber', 'Amber'], ['red', 'Red'], ['blue', 'Blue']]],
            ['pods', 'Pods', [['brown', 'Brown'], ['foil', 'Foil'], ['mixed', 'Mixed']]],
            ['cup', 'Cup', [['glass', 'Glass mug'], ['white', 'White mug'], ['paper', 'Paper cup'], ['travel', 'Travel mug']]],
            ['counter', 'Counter', [['laminate', 'Laminate'], ['stone', 'Stone'], ['wood', 'Wood']]],
            ['shift', 'Light', [['morning', 'Morning'], ['office', 'Office'], ['night', 'Night']]]
        ],
        // The color of the wall at the top of the window
        bar: ({ shift }) => ({ morning: '#ab9b75', office: '#beb79b', night: '#514330' })[shift],
        sharp: false,
        /* Two sizes of each picture, and 'large' as above. The last word says the layout, and which pictures go on around the scene:
           'wide' at the sides, 'high' the wall above, 'tall' more of the counter below too. Windows under 960 wide have the layout of the phones,
           with pictures of its own: 'upright' or 'side' (a phone on its side, a small window), always the large ones (part 7 of css/boring/coffee.css) */
        color(now, size = 1) {
            const own = ['metal', 'glow', 'pods', 'cup', 'counter', 'shift'].map(key => now[key]);
            if (matchMedia('(max-width: 59.99rem)').matches) return [...own, matchMedia('(max-width: 37.49rem) and (min-height: 30.01rem), (max-width: 29.99rem)').matches ? 'upright' : 'side', 'phone'].join('.');
            const unit = Math.min(innerWidth / 1440, Math.max(innerHeight / 810, .74)), high = innerHeight / unit;
            this.sharp ||= unit * devicePixelRatio > 1.05;
            return [...own, !this.sharp ? '1x' : devicePixelRatio > 1.1 ? '2x' : 'large', innerWidth / unit > 1442 ? 'wide' : high > 940 ? 'tall' : high > 812 ? 'high' : 'desk'].join('.');
        },
        wears(color) {
            const [metal, glow, pods, cup, counter, shift, size, room] = color.split('.'), end = size === '1x' ? '-1' : '';
            const all = (files, last = end) => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, `${file}${last}`]));
            /* What Settings, the calendar, Check RDDs and the wording are made of, and the labels for notes and warnings.
               Nobody waits for it, only while Settings is open, so that it changes together with the page */
            const panels = all({ ...Object.fromEntries(['settings', 'calendar', 'day', 'check', 'clip', 'key1', 'key1down', 'key2', 'key2down', 'note', 'warn', 'caution'].map(name => [name, `panel/${name}-${shift}`])), wording: `panel/card-${shift}` }, size === '2x' || room === 'phone' ? '' : '-1');
            const waited = document.getElementById('settings')?.open ? panels : {};
            const piece = names => Object.fromEntries(names.split(' ').map(name => [name, `phone/${name}-${metal}-${shift}`]));
            if (room === 'phone') return {
                needed: { ...piece('page panel'), lit: `scene/lit-${shift}`, slip: `panel/card-${shift}`, pods: `scene/pods-${pods}-${shift}` },
                others: { ...waited, ...piece('top name plate key keydown keyoff cal caldown calc calcdown copy copydown copyoff switch'), rim: `phone/screen-${metal}-${shift}`,
                    ...size === 'upright' ? { ...piece('foot'), shelf: `phone/shelf-${counter}-${shift}` } : { ...piece('bay'), counter: `scene/counter-${counter}-${shift}` },
                    screen: `scene/screen-${glow}-${shift}`, cup: `scene/cup-${cup}-${shift}`, lamps: 'scene/lamps', rack: `scene/rack-${shift}`, wires: `scene/wires-${shift}`, glass: 'scene/glass', grain: 'scene/grain' },
                soon: { ...panels }
            };
            return {
                needed: all({ base: `scene/base-${metal}-${shift}`, lit: `scene/lit-${shift}`, card: `scene/card-${shift}`, pods: `scene/pods-${pods}-${shift}` }),
                others: { ...waited, ...piece('key copydown'), grain: 'scene/grain', glass: 'scene/glass', ...all({
                    screen: `scene/screen-${glow}-${shift}`, counter: `scene/counter-${counter}-${shift}`, keys: `scene/keys-${metal}-${shift}`, cup: `scene/cup-${cup}-${shift}`, lamps: 'scene/lamps',
                    rack: `scene/rack-${shift}`, wires: `scene/wires-${shift}`,
                    ...room === 'wide' && { left: `scene/left-${counter}-${shift}`, right: `scene/right-${counter}-${shift}` },
                    ...['high', 'tall'].includes(room) && { up: `scene/up-${shift}` }, ...room === 'tall' && { down: `scene/down-${counter}-${shift}` }
                }) },
                soon: { ...panels, ...all({ red: `scene/red-${shift}` }) }
            };
        }
    }
];
const boringStyle = now => BORING_STYLES.find(style => style.id === now.style) || BORING_STYLES[0];

/* The styles of the Video games theme, next to Wasteland. Settings has one card, Video games, for all of them, with a row Style under it.
   Wasteland is older than the card and stays a theme of its own with its own name in what a browser has saved, so every look saved since
   version 2.0 is still the same. The others are styles of the theme `games`. `card: 'games'` in the entry of Wasteland puts it under the card,
   and look.js keeps the two together: games.style is the one that was used last, so the card comes back to it.
   TO ADD ONE: the same four steps as for Boring above, with this list, css/games, js/games, images/games and [data-theme="games"].
   Its options need keys and data names that no other style here and no option of Wasteland uses. */
const GAMES_STYLES = [
    {
        ...BORING,
        id: 'fantasy',
        name: 'Dark fantasy',
        css: 'css/games/fantasy.css',
        sheets: color => [`css/games/fantasy/${color.split('.')[0]}.css`],       // each place has a layout of its own, and only that one is loaded
        js: 'js/games/fantasy.js',
        folder: 'images/games/fantasy',
        // Each place has its own letters, and only those are fetched
        fonts: color => color.startsWith('gate') ? ['600 1em "Gate Title"', '500 1em "Gate Text"', '600 1em "Gate Text"'] : ['600 1em "Campfire Title"', '500 1em "Campfire Text"', '700 1em "Campfire Text"'],
        letters: color => (color.startsWith('gate') ? ['Vollkorn-600', 'SourceSans3-500', 'SourceSans3-600'] : ['EBGaramond-600', 'AlegreyaSans-500', 'AlegreyaSans-700']).map(name => `Fonts/Games/${name}.woff2`),
        whole: true,
        options: [
            ['place', 'Place', [['campfire', 'Campfire'], ['gate', 'Gate']]],
            ['fire', 'Fire', [['orange', 'Orange'], ['blue', 'Blue'], ['green', 'Green'], ['violet', 'Violet']]],
            ['banner', 'Banner', [['red', 'Red'], ['black', 'Black'], ['gold', 'Gold'], ['gray', 'Gray']]],
            ['weather', 'Weather', [['snow', 'Snow'], ['ash', 'Ash'], ['rain', 'Rain'], ['clear', 'Clear']]],
            ['cloak', 'Cloak', [['gray', 'Gray'], ['red', 'Red'], ['black', 'Black'], ['fur', 'Fur']]]
        ],
        // The small pictures show the place that is chosen
        small: (key, id, now) => now.place === 'gate' && key !== 'place' ? `gate-${key}-${id}` : `${key}-${id}`,
        note(key) { return key === 'weather' && this.alaska() ? 'Alaska is on and brings its own weather.' : ''; },
        later(color) { return Object.values(this.wears(color).soon).filter(file => !file.startsWith('panel/')); },
        bar: ({ place }) => place === 'gate' ? '#141414' : '#0a0f18',
        // Alaska has a weather of its own, which wins while the switch is on. The page says so on <body>. Before there is one, the address does
        alaska: () => document.body?.dataset.alaska ? document.body.dataset.alaska === 'on' : /[?&]alaska=(standard|remote)\b/.test(location.search),
        sharp: false,
        /* place.fire.banner.weather.cloak.size.room. Two sizes of each picture, and 'large' as above. `room` says which pictures go on around the scene: 'wide' at the sides,
           'tall' above and below. Windows under 960 wide have the layout of the phones: 'upright' or 'side' in the place of the size, and 'phone' */
        color(now, size = 1, alaska = this.alaska()) {
            const own = [now.place, now.fire, now.banner, alaska ? 'alaska' : now.weather, now.cloak];
            if (matchMedia('(max-width: 59.99rem)').matches) return [...own, matchMedia('(max-width: 37.49rem) and (min-height: 30.01rem), (max-width: 29.99rem)').matches ? 'upright' : 'side', 'phone'].join('.');
            const unit = Math.min(innerWidth / 1440, Math.max(innerHeight / 810, .74));
            this.sharp ||= unit * devicePixelRatio > 1.05;
            return [...own, !this.sharp ? '1x' : devicePixelRatio > 1.1 ? '2x' : 'large', innerWidth / unit > 1442 ? 'wide' : innerHeight / unit > 812 ? 'tall' : 'desk'].join('.');
        },
        wears(color) {
            const [place, fire, banner, weather, cloak, size, room] = color.split('.'), end = size === '1x' ? '-1' : '';
            const from = (folder, files, last = end) => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, `${place}/${folder}/${file}${last}`]));
            /* What Settings, the calendar, Check RDDs and the wording are made of: boards and keys of the two places, one sheet of paper for both. It is fetched when the
               hand comes to one of the keys that open these (js/games/fantasy.js). Only while Settings is open the page waits for it, so that both change together */
            const gate = place === 'gate', own = Object.entries({ pboard: 'board', pkey: 'key', pkeyhover: 'key-hover', pkeydown: 'key-down', pkeydim: 'key-dim', pgo: 'go', pgohover: 'go-hover', pgodown: 'go-down', pentry: 'entry', pentryfocus: 'entry-focus', pentrybad: 'entry-bad', pday: 'day-on', pdayhover: 'day-hover', ppick: 'pick' });
            const panels = {
                ...Object.fromEntries(own.map(([name, file]) => [name, `panel/${gate ? 'gate-' : ''}${file}${end}`])), ...Object.fromEntries(Object.entries({ psheet: 'paper', ptoday: 'day-today', pdayfocus: 'day-focus', pline: 'line', ptab: 'tab-on' }).map(([name, file]) => [name, `panel/${file}${end}`])),
                ...from('ui', gate ? { pflag: `mark-${fire}`, poff: 'switch-off', pon: `switch-on-${fire}` } : { pflag: `pennant-${banner}`, poff: 'ak-off', pon: 'ak-on' })
            };
            const waited = document.getElementById('settings')?.open ? panels : {};
            // Phones and other windows under 960 wide: always the large pictures. `size` is 'upright' or 'side' there, see the last part of css/games/fantasy.css
            // The gate: a picture of its own on upright phones, from 600 wide on the one of the desk with the rock closed over it. The stone of the page under both
            if (room === 'phone' && place === 'gate') { const up = size === 'upright', scene = up ? 'phone' : 'wide'; return {
                needed: from(scene, { base: `base-${weather}`, banner: `banner-${weather}-${banner}` }),
                others: {
                    ...waited, ...from('phone', { stone: `ground-${weather}`, strip: 'bar', ...!up && { up: `arch-${weather}`, down: `edge-${weather}` } }),
                    ...from(scene, { roll: `roll-${weather}-${banner}`, glow: `glow-${weather}-${fire}`, hem: `hem-${fire}`, ...!up && weather !== 'clear' && { fall: `fall-${weather}` } }),
                    ...from('wide', { knight: `knight-${weather}-${cloak}`, knightlit: `knight-${weather}-${cloak}-${fire}`, gate: `gate-${fire}`, wagon: 'wagon-cold', wagonlit: `wagon-${fire}`, post: `post-${weather}` }), ...from('wide', { thread: banner === 'gray' ? 'thread-dark' : 'thread' }, '-1'),
                    ...from('ui', { row: 'row', focus: `row-focus-${fire}`, wrong: 'row-wrong', calc: 'calc', calcdown: 'calc-down', key: 'copy', keydown: 'copy-down', keydim: 'copy-dim', cal: 'calendar', off: 'switch-off', on: `switch-on-${fire}`, mark: `mark-${fire}` })
                },
                soon: { ...panels, ...from('wide', { leafleft: `leaf-left-${weather}`, leafright: `leaf-right-${weather}` }), ...from('ui', { note: 'note' }) }
            }; }
            if (room === 'phone') return {
                needed: from(size === 'side' ? 'wide' : 'up', { base: `base-${weather}-dusk`, night: `base-${weather}-night` }),
                others: {
                    ...waited, ...from(size === 'side' ? 'wide' : 'up', { light: `light-${fire}`, ...weather !== 'clear' && { fall: `fall-${weather}` } }), ...from('up', { strip: 'bar', ...size === 'side' && { over: `over-${weather}` } }),
                    key: 'panel/key', keydown: 'panel/key-down', keydim: 'panel/key-dim',
                    ...from('wide', { banner: `banner-${banner}`, knight: `knight-${cloak}-${weather}`, flame: `flame-${fire}`, ...size === 'side' && { down: `down-${weather}` } }),
                    ...from('ui', {
                        band: `band-${weather === 'alaska' ? 'snow' : weather}`, field: 'field', focus: 'field-focus', wrong: 'field-bad', calc: 'calc', calcdown: 'calc-down', cal: 'cal', off: 'ak-off', on: 'ak-on', mark: `pennant-${banner}`,
                        path: 'path', wagon: 'wagon-up', camp: `camp-${fire}`, paper: ['snow', 'alaska'].includes(weather) ? 'paper-up' : 'paper-up-dry', stone: ['ash', 'rain'].includes(weather) ? 'stone-bare' : 'stone'
                    })
                },
                soon: { ...panels, ...from('ui', { warn: 'warn' }) }
            };
            if (place === 'gate') return {
                needed: from('wide', { base: `base-${weather}`, banner: `banner-${weather}-${banner}` }),
                others: {
                    ...waited,
                    ...from('wide', {
                        knight: `knight-${weather}-${cloak}`, knightlit: `knight-${weather}-${cloak}-${fire}`, roll: `roll-${weather}-${banner}`, gate: `gate-${fire}`, glow: `glow-${weather}-${fire}`, hem: `hem-${fire}`,
                        wagon: 'wagon-cold', wagonlit: `wagon-${fire}`, ground: `ground-${weather}`, post: `post-${weather}`, thread: banner === 'gray' ? 'thread-dark' : 'thread',
                        ...weather !== 'clear' && { fall: `fall-${weather}` },
                        ...room === 'wide' && { left: `left-${weather}`, right: `right-${weather}` }, ...room !== 'desk' && { groundright: `ground-right-${weather}` }, ...room === 'tall' && { up: `up-${weather}`, down: `down-${weather}` }
                    }),
                    ...from('ui', { rows: 'rows', focus: `row-focus-${fire}`, wrong: 'row-wrong', calc: 'calc', calchover: 'calc-hover', calcdown: 'calc-down', key: 'copy', keyhover: 'copy-hover', keydown: 'copy-down', keydim: 'copy-dim', cal: 'calendar', calhover: 'calendar-hover', off: 'switch-off', on: `switch-on-${fire}`, mark: `mark-${fire}`, line: 'types-line' })
                },
                soon: { ...panels, ...from('wide', { leafleft: `leaf-left-${weather}`, leafright: `leaf-right-${weather}` }), ...from('ui', { note: 'note' }) }
            };
            return {
                needed: from('wide', { base: `base-${weather}-dusk`, night: `base-${weather}-night` }),
                others: {
                    ...waited,
                    ...from('wide', {
                        banner: `banner-${banner}`, knight: `knight-${cloak}-${weather}`, light: `light-${fire}`, flame: `flame-${fire}`, ...weather !== 'clear' && { fall: `fall-${weather}` },
                        ...room === 'wide' && { left: `left-${weather}`, right: `right-${weather}` }, ...room === 'tall' && { down: `down-${weather}` }
                    }),
                    ...from('ui', {
                        band: `band-${weather === 'alaska' ? 'snow' : weather}`, field: 'field', focus: 'field-focus', wrong: 'field-bad', label: 'label-line', calc: 'calc', calchover: 'calc-hover', calcdown: 'calc-down', key: 'copy', keyhover: 'copy-hover', keydown: 'copy-down', keydim: 'copy-dim',
                        cal: 'cal', calhover: 'cal-hover', off: 'ak-off', on: 'ak-on', mark: `pennant-${banner}`, path: 'path', wagon: 'wagon', camp: `camp-${fire}`, paper: ['snow', 'alaska'].includes(weather) ? 'paper' : 'paper-dry', stone: ['ash', 'rain'].includes(weather) ? 'stone-bare' : 'stone'
                    })
                },
                soon: { ...panels, ...from('ui', { warn: 'warn' }) }
            };
        }
    },
    {
        ...BORING,
        id: 'poster',
        name: 'Movie poster',
        css: 'css/games/poster.css',
        js: 'js/games/poster.js',
        folder: 'images/games/poster',
        fonts: ['400 1em "Poster Title"', '400 1em "Poster Board"', '500 1em "Poster Board"', '400 1em "Poster Text"', '500 1em "Poster Text"', '600 1em "Poster Text"'],
        letters: ['LeagueGothic-400', 'Oswald-400', 'Oswald-500', 'IBMPlexSansCondensed-400', 'IBMPlexSansCondensed-500', 'IBMPlexSansCondensed-600'].map(name => `Fonts/Games/${name}.woff2`),
        whole: true,
        /* TO ADD A MOVIE: one more line here, and its pictures in images/games/poster: wide/poster-dark-<key>, poster-lit-<key>, theater-lit-<key> and down-lit-<key>,
           the same four for Alaska (poster-ak-dark-<key> and so on), each also in half the size with -1 at the end. For phones up/street-dark-<key>, up/street-lit-<key> and both with ak. And small/movie-<key> for Settings. README has the sizes */
        options: [
            ['movie', 'Movie', [['city', 'City'], ['farm', 'Farmhouse'], ['carnival', 'Carnival']]]
        ],
        bar: () => '#05080a',
        // Snow and cold light while the Alaska switch is on. The page says so on <body>. Before there is one, the address does
        alaska: () => document.body?.dataset.alaska ? document.body.dataset.alaska === 'on' : /[?&]alaska=(standard|remote)\b/.test(location.search),
        sharp: false,
        later: color => color.endsWith('phone') ? ['panel/note'] : ['ui/wrong', 'panel/note'],      // the boards wait until a hand comes near a key that opens one (js/games/poster.js)
        // Windows under 960 wide have a layout of their own
        sheets: color => color.endsWith('phone') ? ['css/games/poster-phone.css'] : [],
        /* movie.weather.size.room. Two sizes of each picture, and 'large' for a large window of an ordinary screen. `room` says which pictures go on around the scene:
           'wide' at the sides, 'tall' above and below. Windows under 960 wide: 'upright' or 'low' in the place of the size, and 'phone' */
        color(now, size = 1, alaska = this.alaska()) {
            const own = [now.movie, alaska ? 'alaska' : 'usual'];
            if (matchMedia('(max-width: 59.99rem)').matches) return [...own, matchMedia('(min-width: 35rem) and (max-height: 30rem)').matches ? 'low' : 'upright', 'phone'].join('.');
            const unit = Math.min(innerWidth / 1440, Math.max(innerHeight / 810, .74));
            this.sharp ||= unit * devicePixelRatio > 1.05;
            return [...own, !this.sharp ? '1x' : devicePixelRatio > 1.1 ? '2x' : 'large', innerWidth / unit > 1442 ? 'wide' : innerHeight / unit > 812 ? 'tall' : 'desk'].join('.');
        },
        wears(color) {
            const [movie, weather, size, room] = color.split('.'), cold = weather === 'alaska', ak = cold ? '-ak' : '', end = size === '1x' ? '-1' : '';
            const from = (folder, files, last = '') => Object.fromEntries(Object.entries(files).map(([name, file]) => [name, `${folder}/${file}${last}`]));
            // What Settings, the calendar, Check RDDs and the wording are made of. Fetched when the hand comes to one of the keys that open these; while Settings is open the page waits for it
            const panels = from('panel', { pboard: 'board', ppaper: 'paper', pkey: 'key', pkeyhover: 'key-hover', pkeydown: 'key-down', pgo: 'key-main', ptab: 'tab-on' });
            /* Phones and other windows under 960 wide. `case` is the street with the case on its wall, and the curb. Upright it has the poster in it, from a picture of its own;
               a low window has the two of the desk, in small. Its screens are dense, so the large files, but not for what is shown at half its size */
            if (room === 'phone') {
                const low = size === 'low', cool = cold ? 'ak-' : '', half = low ? '-1' : '';
                return {
                    needed: low ? { ...from('wide', { case: `theater${ak}-dark`, caselit: `theater${ak}-lit-${movie}` }, half), ...from('wide', { bill: `poster${ak}-dark-${movie}`, billlit: `poster${ak}-lit-${movie}` }) }
                        : from('up', { case: `street${ak}-dark-${movie}`, caselit: `street${ak}-lit-${movie}` }),
                    others: {
                        ...document.getElementById('settings')?.open ? panels : {},
                        ...from('up', {
                            wall: 'wall', head: 'head', row: 'row', rowfocus: 'row-focus', rowwrong: 'row-wrong', win: 'window', plate: 'plate', calc: 'calc', calcdown: 'calc-down', clear: 'clear', cleardown: 'clear-down',
                            copy: 'copy', copydown: 'copy-down', copydim: 'copy-dim', strip: 'bar', sheet: `sheet${ak}-dark`, sheetlit: `sheet${ak}-lit`, road: `down${ak}-dark`
                        }),
                        ...from('trip', Object.fromEntries(['cup', 'ball', 'shade', 'cup0', 'ball0'].map(name => [name, cool + name])), half),
                        ...from('ui', { print: `print${ak}-1`, cal: 'cal', off: 'sw-off', on: 'sw-on', underlight: 'under-light', scratch: 'scratch' })
                    },
                    soon: { ...panels, ...from('panel', { note: 'note' }) }
                };
            }
            return {
                needed: from('wide', { theater: `theater${ak}-dark`, theaterlit: `theater${ak}-lit-${movie}`, poster: `poster${ak}-dark-${movie}`, posterlit: `poster${ak}-lit-${movie}` }, end),
                others: {
                    ...document.getElementById('settings')?.open ? panels : {},
                    ...from('wide', {
                        notice: `notice${ak}-dark`, noticelit: `notice${ak}-lit`,
                        ...room === 'wide' && { left: `left${ak}-dark`, leftlit: `left${ak}-lit`, right: `right${ak}-dark`, rightlit: `right${ak}-lit` },
                        ...room === 'tall' && { up: `up${ak}-dark`, uplit: `up${ak}-lit`, down: `down${ak}-dark`, downlit: `down${ak}-lit-${movie}` }
                    }, end),
                    ...from('trip', Object.fromEntries(['cup', 'ball', 'shade', 'cup0', 'ball0'].map(name => [name, (cold ? 'ak-' : '') + name])), end),
                    ...from('ui', {
                        calchover: `calc${ak}-hover`, calcdown: `calc${ak}-down`, clearhover: `clear${ak}-hover`, cleardown: `clear${ak}-down`, copyhover: `copy${ak}-hover`, copydown: `copy${ak}-down`, print: `print${ak}${end}`,
                        cal: 'cal', calhover: 'cal-hover', off: 'sw-off', on: 'sw-on', focus: 'focus', rail: 'focus-rail', underlight: 'under-light', ring: 'ring', ringdim: 'ring-dim', scratch: 'scratch'
                    })
                },
                soon: { ...panels, ...from('ui', { wrong: 'wrong' }), ...from('panel', { note: 'note' }) }
            };
        }
    }
];
const gamesStyle = now => GAMES_STYLES.find(style => style.id === now.style) || GAMES_STYLES[0];

const artStyle = id => [TRUCK, ...BORING_STYLES, ...GAMES_STYLES, ...ART_STYLES].find(style => style.id === id);
const artColor = (style, id) => artStyle(style).colors.find(color => color.id === id);

/* What Boring and Video games have in common. The chosen style, which styleOf finds, says what the page wears */
const wearsStyle = styleOf => ({
    browserColor: now => styleOf(now).bar(now),
    ask: 'Enter the pickup date, weight and distance.',
    typing: 'Finish typing to get the date.',
    inView: '#stats > div',
    inLow: true,
    ready: (now, again, size) => Art.ready(styleOf(now).id, styleOf(now).color(now, size), again),
    finish(now, set, { root, size }) {
        const style = styleOf(now), color = style.color(now, size);
        // Without its files the page is plain but complete
        if (!Art.usable(style.id, color)) return;
        Object.assign(root.dataset, { art: style.id, color }, Object.fromEntries(style.options.map(([key]) => [key, now[key]])));
        const { needed, others, soon } = style.wears(color);
        for (const [name, file] of Object.entries({ ...soon, ...others, ...needed })) set(`--b-${name}`, `url("${new URL(`${style.folder}/${file}.webp?v=${VERSION}`, document.baseURI)}")`);
        set('--b-bar', style.bar(now));
    },
    wears: (now, size) => [styleOf(now).id, styleOf(now).color(now, size)]
});
const stylePicture = id => `${artStyle(id).folder}/small/style-${id}.webp?v=${VERSION}`;
const styleOptions = (styles, styleOf) => styles.flatMap(style => style.options.map(([key, name, list, start]) => ({
    type: 'choice', key, name, data: key, list, start, when: now => styleOf(now) === style, picture: (id, now) => `${style.folder}/small/${style.small?.(key, id, now) || `${key}-${id}`}.webp?v=${VERSION}`,
    ...style.note && { note: () => style.note(key) }
})));

const THEMES = [
    {
        id: 'wasteland',            // styles.css
        name: 'Wasteland',
        card: 'games',              // stands in Settings under the card Video games
        browserColor: '#15170f',
        inView: '.hero',            // on a phone, Calculate scrolls until these are clear of the Copy bar
        options: [
            {
                type: 'presets', name: 'Screen color',
                swatch: p => `hsl(${p.hue} ${p.saturation}% ${p.lightness}%)`,
                list: [
                    ['Phosphor', { hue: 151, saturation: 89, lightness: 55 }],
                    ['Amber', { hue: 39, saturation: 100, lightness: 63 }],
                    ['Cool blue', { hue: 204, saturation: 90, lightness: 68 }],
                    ['White', { hue: 150, saturation: 8, lightness: 90 }],
                    ['Radium', { hue: 84, saturation: 80, lightness: 57 }],
                    ['Coolant', { hue: 180, saturation: 66, lightness: 50 }],
                    ['Red alert', { hue: 8, saturation: 95, lightness: 66 }],
                    ['Ultraviolet', { hue: 285, saturation: 85, lightness: 76 }]
                ]
            },
            {
                type: 'group', name: 'Mix your own color',
                options: [
                    { ...HUE, key: 'hue', name: 'Hue', css: '--hue' },
                    { ...PERCENT, key: 'saturation', name: 'Saturation', css: '--saturation', unit: '%' },
                    { ...PERCENT, key: 'lightness', name: 'Brightness', css: '--brightness', unit: '%', min: 25, max: 95 }
                ]
            },
            // Each paint after the first has a matching [data-finish] line in styles.css
            { type: 'choice', key: 'finish', name: 'Housing paint', data: 'finish', paint: true, list: [['olive', 'Olive'], ['gunmetal', 'Gunmetal'], ['sand', 'Sand'], ['oxide', 'Oxide'], ['blackout', 'Blackout']] },
            { ...PERCENT, key: 'glow', name: 'Glow', css: '--glow', scale: 100 },
            { ...PERCENT, key: 'scanlines', name: 'Scan lines', css: '--scanlines', scale: 100 }
        ],
        finish(now, set, { readable, root }) {
            set('--text-brightness', `${readable(now.hue, now.saturation, now.lightness, 7)}%`);
            set('--dim-brightness', `${readable(now.hue, now.saturation, 20, 6.7)}%`);
            // On a red screen, warnings turn yellow so they still stand out
            root.dataset.redScreen = now.saturation > 30 && (now.hue > 325 || now.hue < 28);
        }
    },
    {
        id: 'games',                // css/games, js/games and images/games. The styles are listed in GAMES_STYLES above, and Wasteland is one more
        name: 'Video games',
        still: now => now.style === 'poster' ? 'Motion is off, so the lights and the cup stay still.' : 'Motion is off, so the date and the wagon stay still.',
        options: [
            { type: 'choice', key: 'style', name: 'Style', picture: id => id === 'wasteland' ? `images/games/style-wasteland.webp?v=${VERSION}` : stylePicture(id), list: [['wasteland', 'Wasteland'], ...GAMES_STYLES.map(({ id, name }) => [id, name])] },
            ...styleOptions(GAMES_STYLES, gamesStyle)
        ],
        ...wearsStyle(gamesStyle)
    },
    {
        id: 'neon',                 // theme-neon.css
        name: 'Neon 80s',
        browserColor: '#0d0221',
        still: 'Motion is off, so the grid, the sign and the truck stay still.',
        options: [
            {
                type: 'presets', name: 'Neon colors',
                swatch: p => `linear-gradient(100deg, hsl(${p.one} 100% 62%) 46%, hsl(${p.two} 100% 58%) 54%)`,
                list: [
                    ['Miami', { one: 322, two: 186 }],
                    ['Laser', { one: 278, two: 140 }],
                    ['Flamingo', { one: 340, two: 28 }],
                    ['Electric', { one: 205, two: 305 }],
                    ['Slime', { one: 96, two: 318 }],
                    ['Cherry', { one: 354, two: 196 }],
                    ['Grape', { one: 268, two: 168 }],
                    ['Lemonade', { one: 48, two: 332 }]
                ]
            },
            {
                type: 'group', name: 'Mix your own pair',
                options: [
                    { ...HUE, key: 'one', name: 'Sign', css: '--neon-one' },
                    { ...HUE, key: 'two', name: 'Trim', css: '--neon-two' }
                ]
            },
            { type: 'choice', key: 'sky', name: 'Sky', data: 'sky', list: [['sunset', 'Sunset'], ['palms', 'Palms'], ['city', 'City'], ['midnight', 'Midnight']] },
            { ...PERCENT, key: 'speed', name: 'Grid speed', css: '--neon-speed', scale: 100 },
            { ...PERCENT, key: 'glow', name: 'Glow', css: '--neon-glow', scale: 100 },
            { type: 'switch', key: 'buzz', name: 'Flickering sign', data: 'buzz' }
        ],
        finish(now, set, { readable, calm, root }) {
            set('--neon-one-light', `${readable(now.one, 100, 62, 6)}%`);
            set('--neon-two-light', `${readable(now.two, 100, 56, 8.8)}%`);
            set('--neon-one-sky', `${calm(now.one, 95, 58, .2)}%`);
            set('--one-line', `hsl(${now.one} 100% ${calm(now.one, 100, 62, .34)}%)`);
            set('--two-line', `hsl(${now.two} 100% ${calm(now.two, 100, 56, .34)}%)`);
            set('--neon-two-mid', `${readable(now.two, 80, 42, 6)}%`);
            // 0 parks the grid, 100 crosses one square in under half a second
            const seconds = 6 / Math.max(now.speed / 10, .5);
            set('--grid-time', `${seconds.toFixed(2)}s`);
            // 30 moves a second: half the work of 60, and still smooth
            set('--grid-steps', Math.round(seconds * 30));
            root.dataset.grid = now.speed > 0 ? 'moving' : 'parked';
        }
    },
    {
        id: 'intake',               // theme-intake.css
        name: 'Intake',
        browserColor: '#17191a',
        still: 'Motion is off, so the lights, the haze, the figure and the truck stay still.',
        ask: 'Enter the pickup date, weight and distance.',      // replaces "Enter these three to get the date."
        typing: 'Finish typing to get the date.',              // replaces "Almost there."
        clock: true,
        options: [
            // Each room has four pictures in images/intake, one per time of day: hall-morning.webp and so on
            { type: 'choice', key: 'room', name: 'Room', data: 'room', picture: value => `images/intake/${value}-small.webp`, list: [['hall', 'Hall'], ['records', 'Records'], ['dock', 'Dock'], ['corridor', 'Corridor']] },
            { type: 'choice', key: 'time', name: 'Time of day', data: 'time', hint: 'Auto follows your clock.', list: [['auto', 'Auto'], ['morning', 'Morning'], ['midday', 'Midday'], ['evening', 'Evening'], ['night', 'Night']] },
            { ...PERCENT, key: 'haze', name: 'Haze', css: '--haze', scale: 100 },
            { type: 'switch', key: 'figure', name: 'Figure at the window', data: 'figure' },
            { type: 'switch', key: 'lights', name: 'Failing lights', data: 'lights' }
        ],
        finish(now, set, { root }) {
            const hour = now.time === 'auto' ? timeOfDay() : now.time;
            root.dataset.hour = hour;
            set('--view', `url("${new URL(`images/intake/${now.room}-${hour}.webp?v=${VERSION}`, document.baseURI)}")`);
        }
    },
    {
        id: 'artbox',               // theme-artbox.css, and one stylesheet per style in css/art
        name: 'Art Box',
        browserColor: now => artColor(now.style, now[now.style]).bar,
        still: 'Motion is off, so nothing in the picture moves.',
        ask: 'Enter the pickup date, weight and distance.',
        typing: 'Finish typing to get the date.',
        inView: '#stats > div',     // on a phone, Calculate scrolls until these are clear of the Copy bar too
        options: [
            { type: 'choice', key: 'style', name: 'Style', picture: id => `images/art/${id}/small.webp?v=${VERSION}`, heading: id => artStyle(id).heading, list: ART_STYLES.map(({ id, name }) => [id, name]) },
            // One set of colors per style. Each style remembers its own, and only the chosen style's set shows
            ...ART_STYLES.map(style => ({
                type: 'choice', key: style.id, name: 'Color', when: now => now.style === style.id,
                ...(style.colors[0].swatch ? { swatch: id => artColor(style.id, id).swatch } : { picture: id => `images/art/${style.id}/${id}/small.webp?v=${VERSION}` }),
                list: style.colors.map(({ id, name }) => [id, name])
            }))
        ],
        ready: (now, again) => Art.ready(now.style, now[now.style], again),
        finish(now, set, { root }) {
            // Without its stylesheet, a style is left off and the page is plain but complete
            if (Art.usable(now.style, now[now.style])) { root.dataset.art = now.style; root.dataset.color = now[now.style]; }
        },
        wears: now => [now.style, now[now.style]]
    },
    {
        id: 'truck',                // theme-truck.css. The pictures are listed in TRUCK above
        name: 'Semi truck',
        browserColor: now => TRUCK.scenery[now.scenery].bar,
        still: 'Motion is off, so the truck and the things in the cab stay still.',
        ask: 'Enter the pickup date, weight and distance.',
        typing: 'Finish typing to get the date.',
        inView: '#stats > div',
        inLow: true,
        options: [
            { type: 'choice', key: 'scenery', name: 'Scenery', data: 'scenery', picture: id => `images/truck/small/${id}.webp?v=${VERSION}`, list: [['coast', 'Pacific Coast'], ['rockies', 'Rocky Mountains'], ['plains', 'Great Plains'], ['newengland', 'New England'], ['keys', 'Florida Keys'], ['desert', 'Desert at night']] },
            { type: 'choice', key: 'hang', name: 'Hanging from the roof', data: 'hang', picture: id => `images/truck/small/${id === 'none' ? 'none-hang' : id}.webp?v=${VERSION}`, list: [['dice', 'Dice'], ['tags', 'Dog tags'], ['cone', 'Pine cone'], ['none', 'None']] },
            { type: 'choice', key: 'dash', name: 'On the dash', data: 'dash', picture: id => `images/truck/small/${id === 'none' ? 'none-dash' : id}.webp?v=${VERSION}`, list: [['hula', 'Hula girl'], ['dog', 'Dog'], ['cactus', 'Cactus'], ['none', 'None']] },
            { type: 'choice', key: 'lamps', name: 'Cabin lights', data: 'lamps', picture: id => `images/truck/small/lamp-${id}.webp?v=${VERSION}`, list: [['amber', 'Amber'], ['red', 'Red'], ['blue', 'Blue'], ['green', 'Green'], ['off', 'Off']] }
        ],
        ready: (now, again, size) => Art.ready(TRUCK.id, TRUCK.color(now, size), again),
        finish(now, set, { root, size }) {
            const color = TRUCK.color(now, size);
            // Without its files the page is plain but complete
            if (!Art.usable(TRUCK.id, color)) return;
            Object.assign(root.dataset, { art: TRUCK.id, color, scenery: now.scenery, hang: now.hang, dash: now.dash, lamps: now.lamps });
            const { needed, others, soon } = TRUCK.wears(color);
            for (const [name, file] of Object.entries({ ...TRUCK.panels(color), ...soon, ...needed, ...others })) set(`--t-${name}`, `url("${new URL(`${TRUCK.folder}/${file}.webp?v=${VERSION}`, document.baseURI)}")`);
            set('--t-sky', TRUCK.scenery[now.scenery].bar);
        },
        wears: (now, size) => [TRUCK.id, TRUCK.color(now, size)]
    },
    {
        id: 'boring',               // css/boring, js/boring and images/boring, a set of files for each style. The styles are listed in BORING_STYLES above
        name: 'Boring',
        still: 'Motion is off, so the date and the truck stay still.',
        options: [
            // Only once there are two
            ...(BORING_STYLES.length > 1 ? [{ type: 'choice', key: 'style', name: 'Style', picture: stylePicture, list: BORING_STYLES.map(({ id, name }) => [id, name]) }] : []),
            ...styleOptions(BORING_STYLES, boringStyle)
        ],
        ...wearsStyle(boringStyle)
    }
];
