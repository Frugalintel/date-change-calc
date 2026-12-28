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
     choice    pick one. The first is the default; the others put data-<data>="value" on the page.
               With `picture`, a function that names an image for each value, it shows small pictures.
               `hint` is a line of help under the buttons
     switch    on or off. On is the default; off puts data-<data>="off" on the page
     group     options tucked under a heading that opens and closes

   Optional: finish(now, set, tools) works out extra CSS variables from the chosen values,
   `still` is the note Settings shows when motion is off and some options have nothing to move,
   and `clock: true` runs finish again every few minutes, for a theme that follows the time of day. */
const HUE = { type: 'slider', min: 0, max: 360, rainbow: true };
const PERCENT = { type: 'slider', min: 0, max: 100 };

// The Intake theme's time of day, from the visitor's own clock
const timeOfDay = (hour = new Date().getHours()) => hour < 5 ? 'night' : hour < 10 ? 'morning' : hour < 16 ? 'midday' : hour < 20 ? 'evening' : 'night';

const THEMES = [
    {
        id: 'wasteland',            // styles.css
        name: 'Wasteland',
        browserColor: '#15170f',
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
        id: 'neon',                 // theme-neon.css
        name: 'Neon 80s',
        browserColor: '#0d0221',
        still: 'Motion is off, so the grid and the sign stay still.',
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
        still: 'Motion is off, so the lights, the haze and the figure stay still.',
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
            set('--view', `url("${new URL(`images/intake/${now.room}-${hour}.webp?v=2.2.0`, document.baseURI)}")`);
        }
    }
];
