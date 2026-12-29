/* THE PAGE
   Reads the form, asks calc.js for the answer, and shows it.
   The rules are in calc.js, the tables and wording in the data folder, colours in look.js,
   the calendar in calendar.js and the Settings panel in settings.js. */
const $ = id => document.getElementById(id);
const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
};
// Leaves the element alone when nothing changed, so selected text stays selected and clicks still land
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const makeButton = (className, text) => Object.assign(make('button', className, text), { type: 'button' });
const icon = name => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'use')).setAttribute('href', `#i-${name}`);
    return svg;
};

const App = (() => {
    const body = document.body;
    const FIELDS = ['packDate', 'loadDate', 'weight', 'distance'];
    const DATES = ['packDate', 'loadDate'];
    const NAMES = { loadDate: 'pickup date', weight: 'weight', distance: 'distance' };
    const touch = matchMedia('(pointer: coarse)');
    const params = new URLSearchParams(location.search);

    let result = null;          // the current answer, or null
    let messageText = '';       // exactly what the message box shows and a copy button puts on the clipboard
    let replying = false;       // the message box shows the reply to the agent instead of the chosen type
    let lastDate = 'loadDate';  // the date box edited most recently
    let committed = false;      // Calculate was pressed and nothing has been typed since


    /* ---------- Message types ---------- */

    // A visitor's own wording, saved by the Settings panel. Damaged entries are ignored.
    const ownWording = {};
    const WORDINGS = [...MESSAGES, AGENT_REPLY];
    function loadWording() {
        const saved = Look.store.object('rddMessages');
        WORDINGS.forEach(({ id }) => {
            const own = saved[id];
            delete ownWording[id];
            if (own && typeof own.text === 'string') ownWording[id] = { text: own.text, textNoPack: typeof own.textNoPack === 'string' ? own.textNoPack : null };
        });
    }
    loadWording();
    addEventListener('storage', event => { if (event.key === 'rddMessages') { loadWording(); renderMessage(); } });
    const messageFor = id => ({ ...WORDINGS.find(m => m.id === id), ...ownWording[id] });

    let type = MESSAGES[0].id;
    MESSAGES.forEach((m, i) => {
        const key = make('label', 'type-key');
        key.title = [m.spread && `${m.spread === 'out' ? 'Out of' : 'In'} spread, ${m.planned === 'yes' ? 'planned dates are in DPS' : 'no planned dates in DPS'}`, m.about, `Alt+${i + 1}`].filter(Boolean).join('. ');
        Object.assign(key.dataset, m.spread ? { spread: m.spread, planned: m.planned } : { apart: m.id });
        key.append(Object.assign(make('input'), { type: 'radio', name: 'message-type', value: m.id, autocomplete: 'off', title: key.title }), make('span', '', m.name));
        $('type-keys').append(key);
    });
    /* The headings of the small table: the two questions that lead to one of the four codes.
       They come after the keys, so themes that style the keys by position are not disturbed. */
    [['col no', 'No planned dates'], ['col yes', 'Planned in DPS'], ['row out', 'Out of spread'], ['row in', 'In spread']].forEach(([place, words]) => {
        const head = make('span', `type-head ${place}`, words);
        head.dataset.for = 'wasteland';
        head.setAttribute('aria-hidden', 'true');       // the title of each key says it
        $('type-keys').append(head);
    });
    function setType(id, remember) {
        const at = MESSAGES.findIndex(m => m.id === id);
        if (at < 0) return;
        type = id;
        $('type-keys').children[at].firstChild.checked = true;
        if (remember) Look.store.set('rddFormat', id);
    }
    // The reply to the agent can be shown too, without changing the chosen type
    function chooseType(id) {
        replying = id === AGENT_REPLY.id;
        if (!replying) setType(id, true);
        renderMessage();
    }
    const shownType = () => replying ? AGENT_REPLY.id : type;
    // Pressing the type that is already chosen is no change, but it puts that message back after a reply
    ['change', 'click'].forEach(name => $('type-keys').addEventListener(name, event => { if (event.target.value) chooseType(event.target.value); }));


    /* ---------- Reading the form ---------- */

    const regions = [...document.querySelectorAll('[name="alaska-region"]')];
    regions.forEach(radio => { radio.parentElement.querySelector('b').textContent = `+${TRANSIT.alaska[radio.value]} days`; });
    const alaskaOn = () => $('alaska-toggle').getAttribute('aria-checked') === 'true';
    const readForm = () => ({
        pack: $('packDate').value, load: $('loadDate').value,
        weight: $('weight').value, distance: $('distance').value,
        alaska: alaskaOn() ? regions.find(r => r.checked).value : 'off'
    });

    // While someone is still typing, 07/15/20 is probably on its way to 07/15/2026
    const halfTypedYear = id => document.activeElement === $(id) && /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2}$/.test($(id).value.trim());

    // Rewrites a date as MM/DD/YYYY. Anything that isn't a date is left as typed.
    function tidyDate(id) {
        const date = Calc.parseDate($(id).value);
        if (date) $(id).value = Calc.toUS(date);
    }

    function showError(id, text) {
        const error = $(`${id}-error`);
        document.querySelector(`[data-field="${id}"]`).classList.toggle('bad', Boolean(text));
        $(id).setAttribute('aria-invalid', Boolean(text));
        error.hidden = !text;
        if (!text) error.replaceChildren();
        else if (error.textContent !== text) error.replaceChildren(icon('warn'), make('span', '', text));
    }

    // The weekday beside each date label catches a mistyped date early
    function showWeekday(id) {
        const date = halfTypedYear(id) ? null : Calc.parseDate($(id).value);
        const name = date ? date.toLocaleDateString('en-US', { weekday: 'long' }) : '';
        $(`${id}-day`).replaceChildren(name.slice(0, 3), make('span', 'day-rest', name.slice(3)));
        $(`${id}-day`).parentElement.classList.toggle('dated', Boolean(date));     // lets a theme drop "optional" once a day shows
        $(`${id}-day`).classList.toggle('off', Boolean(date && Calc.nonBusinessReason(date)));
    }

    const shipment = r => r && [r.pack, r.load, r.weight, r.distance, r.portDays].join();

    /* Works out the answer from what is on the form right now.
       Runs on every change, so an old RDD can never sit next to new details.
       `all`: also point out empty and unfinished boxes (Enter or Calculate). */
    function update({ all = false, reveal = false } = {}) {
        const answer = Calc.calculate(readForm());
        const errors = { ...answer.errors };
        const waiting = !all && DATES.some(halfTypedYear);
        const before = result;
        result = answer.errors || waiting ? null : answer;
        if (shipment(result) !== shipment(before)) replying = false;
        committed = all;

        // Both dates are fine on their own: put the message beside the one just changed
        if (errors.loadDate && lastDate === 'packDate' && Calc.parseDate($('packDate').value) && Calc.parseDate($('loadDate').value)) {
            errors.packDate = 'Pack date is after the pickup date';
            delete errors.loadDate;
        }

        FIELDS.forEach(id => {
            const text = $(id).value.trim();
            const wasShown = !$(`${id}-error`).hidden;
            // Hold back "enter a valid date" while the date is still being typed
            const typing = document.activeElement === $(id) && (DATES.includes(id) ? halfTypedYear(id) || !Calc.parseDate(text) : !(Calc.parseNumber(text) > 0));
            showError(id, (all || (!typing && (text || wasShown))) && errors[id] || null);
        });
        $('lamp-check').dataset.on = Boolean(document.querySelector('.field.bad'));
        DATES.forEach(showWeekday);
        if (!$('undo').hidden && FIELDS.some(id => $(id).value)) $('undo').hidden = true;

        renderAnswer(errors, reveal || (!before && result));
        if (result && (reveal || !before || result.portDays !== before.portDays)) drive(!before);
        renderMessage();
        announce(all);
        return result;
    }


    /* ---------- Showing the answer ---------- */

    const dayCount = (from, to) => Math.round((to - from) / 864e5);
    const shortDate = date => `${date.toLocaleDateString('en-US', { weekday: 'short' })} ${Calc.toUS(date).slice(0, 5)}`;

    // Wasteland draws the trip in place of the day strip, so each is only built where it is shown
    const drawsTrip = () => Look.theme().id === 'wasteland';

    function renderAnswer(errors, reveal) {
        const r = result, trip = drawsTrip();
        body.dataset.state = r ? 'ready' : 'empty';
        $('lamp-ready').dataset.on = Boolean(r);
        $('lamp-peak').dataset.on = Boolean(r && r.peak);
        $('stats').hidden = !r;
        $('route').hidden = !r || trip;
        $('trip').hidden = !r || !trip;
        if (!r || trip) $('route-days').replaceChildren();
        $('checklist').hidden = Boolean(r);

        if (!r) {
            put($('delivery-date'), '--');
            $('delivery-date').style.removeProperty('--letters');
            ['transit-days', 'season', 'load-spread'].forEach(id => { $(id).textContent = '--'; });
            $('transit-note').textContent = '';
            $('trip').classList.remove('go');
            renderChecklist(errors);
            renderNotes(linkNote());
            Art.date(null, false);
            return;
        }

        const [weekday, ...rest] = Calc.toLong(r.rdd).split(' ');
        if ($('delivery-date').textContent !== Calc.toLong(r.rdd)) {
            const [month, day, year] = rest;
            const date = make('span', 'rdd-date', `${month} ${day}`);
            date.append(make('b', 'rdd-year', ` ${year}`));
            $('delivery-date').replaceChildren(make('span', 'rdd-weekday', weekday), ' ', date);
            $('delivery-date').style.setProperty('--letters', month.length + day.length + 1);   // lets a theme fill the line
        }
        put($('transit-days'), String(r.days));
        put($('transit-note'), r.portDays ? `(${r.baseDays} + ${r.portDays} Alaska)` : '');
        put($('season'), `${r.peak ? 'Peak' : 'Non-peak'}${trip ? '' : ' season'}`);        // its heading says Season there
        put($('load-spread'), `${Calc.toUS(r.earliest)} to ${Calc.toUS(r.latest)}`);
        if (trip) renderTrip(r); else renderRoute(r);
        renderNotes(notesFor(r));

        if (reveal && Look.moving()) {
            const crt = document.querySelector('.crt');
            crt.classList.remove('reveal');
            void crt.offsetWidth;       // restarts the animation
            crt.classList.add('reveal');
        }
        Art.date(r, Boolean(reveal));
    }

    // A link can ask for Alaska in a way the page doesn't know, such as alaska=yes
    let unknownAlaska = '';
    const linkNote = () => unknownAlaska ? [{ warn: true, text: `The link says alaska=${unknownAlaska}, which isn't +5 or +16. Set Alaska by hand.` }] : [];

    function notesFor(r) {
        const notes = linkNote();
        const on = reason => reason === 'Closure day' ? 'a closure day' : reason;
        const away = dayCount(new Date(), r.load);
        if (away < -180) notes.push({ warn: true, text: `Pickup date is in the past, ${r.load.getFullYear()}. Check the year.` });
        if (away > 550) notes.push({ warn: true, text: `Pickup date is over a year away, ${r.load.getFullYear()}. Check the year.` });
        if (r.movedFrom) notes.push({ moved: true, text: `RDD moved off ${on(r.movedFrom)}, ${Calc.toUS(r.rawRdd)}, to the next business day.` });
        if (r.loadNote) {
            const weekend = /^(Satur|Sun)day$/.test(r.loadNote);
            notes.push({ warn: true, text: `New pickup date is ${r.loadNote === 'Closure day' ? on(r.loadNote) : weekend ? `a ${r.loadNote}` : `a holiday, ${r.loadNote}`}.` });
        }
        if (r.weight > 30000) notes.push({ warn: true, text: `Weight is ${r.weight.toLocaleString('en-US')} lbs. Check it.` });
        if (r.distance > 3000 && !alaskaOn()) notes.push({ warn: true, text: 'Over 3,000 miles. Alaska shipment?', button: 'Turn on Alaska', run: () => { setAlaska(true); regions.find(radio => radio.checked).focus(); } });
        return notes;
    }

    let shownNotes = '';
    function renderNotes(notes) {
        const text = notes.map(note => note.text).join('\n');
        if (text === shownNotes) return;
        shownNotes = text;
        $('notes').hidden = !notes.length;
        $('notes').replaceChildren(...notes.map(note => {
            const item = make('li', note.moved ? 'rdd-moved' : '');     // Wasteland's trip says this one itself
            item.append(icon(note.warn ? 'warn' : 'info'), make('span', '', note.text));
            if (note.button) {
                const button = makeButton('glass-button', note.button);
                button.addEventListener('click', note.run);
                item.append(button);
            }
            return item;
        }));
    }

    const missing = () => Object.keys(NAMES).filter(id => !$(id).value.trim()).map(id => NAMES[id]);
    const listed = words => words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0];

    let lastErrors = {};
    function renderChecklist(errors = lastErrors) {
        lastErrors = errors;
        const needed = missing();
        // The real problem first: a wrong pack date blocks the answer even when everything else is fine
        const packWrong = errors.packDate && !$('packDate-error').hidden;
        $('lead').classList.toggle('warn', Boolean(packWrong));
        $('lead-text').textContent = !$('undo').hidden ? 'Cleared. Ready for a new shipment.'
            : packWrong ? `${errors.packDate}.`
            : needed.length === 3 ? (Look.theme().ask || 'Enter these three to get the date.')
            : needed.length ? `Still needed: ${listed(needed)}.`
            : (Look.theme().typing || 'Almost there.');
        document.querySelectorAll('#checklist li').forEach(item => {
            const id = item.dataset.need;
            const typing = document.activeElement === $(id) && $(`${id}-error`).hidden;
            const status = !$(id).value.trim() ? 'needed' : typing && (errors[id] || halfTypedYear(id)) ? 'typing' : errors[id] ? 'check' : 'ok';
            item.dataset.status = status;
            item.querySelector('b').textContent = { needed: 'Needed', typing: 'Typing', ok: 'OK', check: 'Check' }[status];
        });
        if (!needed.length && !packWrong && document.querySelector('.field.bad')) $('lead-text').textContent = 'Fix the marked box to get the date.';
    }

    /* The day strip: one cell for each day, from the first date that matters to the RDD */
    function renderRoute(r) {
        const packIsFar = r.pack && dayCount(r.pack, r.earliest) > 9;
        const start = r.pack && !packIsFar && r.pack < r.earliest ? r.pack : r.earliest;
        const total = dayCount(start, r.rdd) + 1;
        const at = date => dayCount(start, date) / total * 100;
        const travelEnd = Calc.addDays(r.load, r.baseDays);
        const top = $('route-top'), holidays = [];
        let hasOff = false;
        top.replaceChildren();

        const label = (className, text, percent) => {
            const el = make('span', className, text);
            el.style.left = `${percent}%`;
            top.append(el);
        };
        const packAt = r.pack ? packIsFar ? 0 : at(r.pack) : null;
        if (r.pack) label('', packIsFar ? `Pack ${Calc.toUS(r.pack)}, ${dayCount(r.pack, r.load)} days before pickup` : `Pack ${shortDate(r.pack)}`, packAt);

        const cells = [];
        for (let i = 0; i < total; i++) {
            const day = Calc.addDays(start, i);
            const reason = Calc.nonBusinessReason(day);
            const cell = make('i', '', day.getDate());
            const names = [day < r.load ? 'before' : day <= travelEnd ? 'travel' : day <= r.rawRdd ? 'port' : 'moved'];
            if (reason) { names.push('off'); hasOff = true; }
            if (day >= r.earliest && day <= r.latest) names.push('spread');
            if (r.pack && +day === +r.pack) names.push('pack');
            if (+day === +r.load) names.push('load');
            if (+day === +r.rdd) names.push('due');
            cell.className = names.join(' ');
            cells.push(cell);
            if (reason && !/^(Satur|Sun)day$/.test(reason)) holidays.push(`${reason} ${Calc.toUS(day).slice(0, 5)}`);
            // Month names, where they don't run into the pack label
            const clear = packAt === null || (!packIsFar && at(day) - packAt > 36);
            if (day.getDate() === 1 && clear && at(day) < 93) label('month', day.toLocaleDateString('en-US', { month: 'short' }), at(day));
        }
        $('route').dataset.top = Boolean(top.children.length);
        $('route').dataset.long = total > 38;
        $('route').dataset.dense = total > 33 ? 'very' : total > 27 ? 'yes' : 'no';     // how much room the day numbers need
        $('route').style.setProperty('--days', total);
        $('route-days').replaceChildren(...cells);
        $('route-load').textContent = `Pickup ${shortDate(r.load)}`;
        $('route-load').style.marginLeft = `min(${at(r.load)}%, 45%)`;
        $('route-rdd').textContent = `RDD ${shortDate(r.rdd)}`;

        const keys = [];
        const key = (className, text) => { const item = make('span'); item.append(make('i', className), text); keys.push(item); };
        key('before spread', 'Pickup spread');
        if (hasOff) key('travel off', holidays.length ? `Weekend or holiday (${holidays.join(', ')})` : 'Weekend');
        if (r.portDays) key('port', `Alaska +${r.portDays}`);
        if (r.rdd > r.rawRdd) key('moved', `Moved +${dayCount(r.rawRdd, r.rdd)}`);
        $('route-key').replaceChildren(...keys);
    }

    /* Wasteland's own drawing: the packed box, the loading, and the road the truck takes to the RDD.
       The words under the road are the length of it: "18 days + 1 day (Sunday)". */
    const daysText = n => `${n} ${n === 1 ? 'day' : 'days'}`;

    // Every reason the RDD moved, in the order it met them: "Sunday", "weekend and Labor Day", "Thanksgiving"
    function movedPast(r) {
        const short = { 'Martin Luther King Jr. Day': 'MLK Day', 'Independence Day': '4th of July', 'Thanksgiving Day': 'Thanksgiving', 'Christmas Day': 'Christmas', 'Closure day': 'closure day', Saturday: 'weekend' };
        const reasons = [];
        for (let day = r.rawRdd; day < r.rdd; day = Calc.addDays(day, 1)) reasons.push(Calc.nonBusinessReason(day));
        // A Saturday and the Sunday after it are one weekend
        return listed([...new Set(reasons.filter((reason, i) => reason !== 'Sunday' || reasons[i - 1] !== 'Saturday').map(reason => short[reason] || reason))]);
    }
    const lengthOf = r => [daysText(r.baseDays), r.portDays && `${r.portDays} Alaska`,
        r.movedFrom && `${daysText(dayCount(r.rawRdd, r.rdd))} (${movedPast(r)})`].filter(Boolean).join(' + ');

    function renderTrip(r) {
        const words = lengthOf(r);
        $('trip').dataset.pack = Boolean(r.pack);
        $('trip').dataset.room = words.length > 54 ? 'most' : words.length > 43 ? 'much' : words.length > 29 ? 'some' : 'little';
        put($('trip-pack'), r.pack ? shortDate(r.pack) : '');
        put($('trip-load'), shortDate(r.load));
        put($('trip-rdd'), shortDate(r.rdd));
        // Where the words take two lines, the last part starts the second one: "+ 1 day (Sunday)"
        const [, days, more] = words.match(/^(.*?)(\+[^+]*)?$/);
        if ($('trip-days').textContent !== words) $('trip-days').replaceChildren(days, ...more ? [make('span', '', more)] : []);
        put($('trip-words'), `${r.pack ? `Pack ${shortDate(r.pack)}, pickup` : 'Pickup'} ${shortDate(r.load)}, RDD ${shortDate(r.rdd)}: ${words}.`);
    }

    // One drive from the pickup to the RDD. A truck that is already on its way goes on, and the dates are right all the while
    function drive(first) {
        const trip = $('trip').classList;
        if (!drawsTrip() || !Look.moving() || trip.contains('go')) return;
        trip.toggle('first', first);        // nothing stood at the house before
        trip.add('go');
    }
    $('trip-ride').addEventListener('animationend', e => { if (e.animationName === 'ride') $('trip').classList.remove('go'); });

    // Another theme: the strip and the trip change places. Without motion the truck is at the RDD at once
    let shownTheme = Look.theme().id;
    document.addEventListener('look', () => {
        if (!Look.moving()) $('trip').classList.remove('go');
        if (shownTheme === Look.theme().id) return;
        shownTheme = Look.theme().id;
        $('trip').classList.remove('go');
        if (result) renderAnswer({}, false);
        renderCopy();       // the small line on the button differs too
    });

    // Before there is an answer, the message shows blanks where the dates will go
    const BLANKS = { pack: '[pack date]', load: '[pickup date]', rdd: '[RDD]', earliest: '[earliest]', latest: '[latest]', days: '[days]' };

    // Empty without an answer, or when nothing but blank lines would be left
    function filled(id) {
        const text = result ? Calc.fillMessage(messageFor(id), result) : '';
        return text.trim() && text;
    }

    function renderMessage() {
        const message = messageFor(shownType());
        const next = filled(shownType());
        if (next !== messageText) endCopied();
        messageText = next;

        const shown = result ? messageText : message.text.replace(/\{(\w+)\}/g, (whole, key) => Object.hasOwn(BLANKS, key) ? BLANKS[key] : whole);
        const words = result && !messageText ? 'This wording is empty without a pack date. Add a pack date, or change the wording.' : shown;
        const parts = words.split(/(\d\d\/\d\d\/\d{4}|\[(?:pack date|pickup date|RDD|earliest|latest|days)\])/);
        // Every second part is a date or a blank
        if ($('message-text').textContent !== words) $('message-text').replaceChildren(...parts.map((part, i) => i % 2 ? make('b', '', part) : document.createTextNode(part)));
        $('message-title').textContent = replying ? message.name : `${message.name} message`;
        renderCopy();
    }

    function renderCopy() {
        const ready = result && filled(type), done = copied && !replying, doneReply = copied && replying;
        $('copy-dates').setAttribute('aria-disabled', !ready);
        $('copy-agent').setAttribute('aria-disabled', !filled(AGENT_REPLY.id));
        body.dataset.copied = doneReply ? 'reply' : copied;
        put($('copy-label'), done ? `Copied ${messageFor(type).name}` : `Copy ${messageFor(type).name} message`);
        put($('agent-label'), doneReply ? 'Copied agent reply' : 'Copy agent reply');
        const needed = missing();
        put($('copy-note'), ready ? (drawsTrip() && MESSAGES.find(m => m.id === type).about || `RDD ${Calc.toUS(result.rdd)}`)
            : result ? 'Nothing to copy' : needed.length ? `Needs ${needed.map(word => word.replace(' date', '')).join(', ')}` : 'Check the dates and numbers');
        $('copy-dates').querySelector('use').setAttribute('href', done ? '#i-check' : '#i-copy');
        $('copy-agent').querySelector('use').setAttribute('href', doneReply ? '#i-check' : '#i-copy');
    }

    // Screen readers hear the answer once typing pauses, not on every key
    let speakTimer;
    function say(text, wait) {
        clearTimeout(speakTimer);
        speakTimer = setTimeout(() => {
            $('live').textContent = '';
            setTimeout(() => { $('live').textContent = text; }, 30);
        }, wait);
    }
    const texts = selector => [...document.querySelectorAll(selector)].map(el => el.textContent);
    const spokenDate = () => [`Required delivery date: ${Calc.toLong(result.rdd)}.`, ...texts('#notes li > span')].join(' ');
    let announced = '';
    function announce(now) {
        const text = result ? `${spokenDate()} ${result.days} transit days. ${result.peak ? 'Peak' : 'Non-peak'} season.` : texts('.field .error:not([hidden])').map(t => `${t}.`).join(' ');
        if (text === announced && !now) return;     // already said, such as when moving between boxes
        announced = text;
        say(text, now ? 50 : 900);
    }


    /* ---------- Copy ---------- */

    let copied = false;     // stays true until the message changes
    function endCopied() { copied = false; }

    async function writeClipboard(text) {
        try { await navigator.clipboard.writeText(text); return true; } catch { /* try the older way */ }
        const area = Object.assign(make('textarea', 'vh'), { value: text });
        const focused = document.activeElement;
        (document.querySelector('dialog[open]') || body).append(area);      // nothing outside an open panel can be selected
        area.select();
        let done = false;
        try { done = document.execCommand('copy'); } catch { /* reported by copy() */ }
        area.remove();
        focused?.focus({ preventScroll: true });
        return done;
    }

    // The big button copies the chosen type and the small one the reply. The message box shows what was copied
    async function copy(reply = false) {
        if (result) { replying = reply; renderMessage(); }
        const text = messageText;
        if (!text) return commit();     // points out what is missing
        const done = await writeClipboard(text);
        if (text !== messageText) return;   // the form changed while copying
        copied = done;
        renderCopy();
        if (reply) showReplyButton();
        if (done) return say(`${$('message-title').textContent} copied. ${spokenDate()}`, 0);
        getSelection().selectAllChildren($('message-text'));
        if (reply) $('agent-label').textContent = 'Blocked. Press Ctrl+C';
        else $('copy-note').textContent = 'Blocked by the browser. Press Ctrl+C';
        say('Copying was blocked. The message is selected. Press Control C.', 0);
    }
    // On a phone the reply is often longer than the message before it, and pushes the button and the stamp that say "Copied" behind the Copy bar
    function showReplyButton() {
        if (innerWidth >= 960) return;
        const bottom = Math.max(...[$('copy-agent'), document.querySelector('.stamp')].map(el => el.getBoundingClientRect().bottom));
        const hidden = bottom + 8 - Math.min(document.querySelector('.deck').getBoundingClientRect().top, innerHeight);
        if (hidden > 0) scrollBy({ top: hidden, behavior: Look.moving() ? 'smooth' : 'auto' });
    }
    $('copy-dates').addEventListener('click', () => copy());
    $('copy-agent').addEventListener('click', () => copy(true));


    /* ---------- Typing ---------- */

    // Adds the slashes and leading zeros while typing at the end of the box: 71526, 7/15/26 or 07152026
    function assistDate(event) {
        const el = event.target;
        if (!/^insert(Text|CompositionText)$/.test(event.inputType) || event.data?.length !== 1 || el.selectionStart !== el.value.length) return;
        const next = el.value
            .replace(/^\d{1,2}\/\d{1,2}\/\d{4}(\d)$/, '$1')         // the box was full, so this digit starts a new date
            .replace(/\/[/.\- ]$/, '/')
            .replace(/^(0[1-9]|1[0-2])(\d)$/, '$1/$2')              // a slash was deleted, then typing went on
            .replace(/^(\d{1,2}\/\d{2})(\d)$/, '$1/$2')
            .replace(/^([3-9])$/, '0$1/')
            .replace(/^(0[1-9]|1[0-2])$/, '$1/')
            .replace(/^(\d{1,2}\/)([4-9])$/, '$10$2/')
            .replace(/^(\d{1,2}\/\d{2})$/, '$1/');
        if (next !== el.value) el.value = next;
    }

    /* Leaving a box can show or hide an error line, which moves the buttons below it.
       If the box was left by pressing a button, wait for the release so the click still lands. */
    let pressed = false, left = [];
    function leave(id) {
        left.push(id);
        if (!pressed) settle();
    }
    function settle() {
        if (!left.length) return;
        left.filter(id => DATES.includes(id)).forEach(tidyDate);
        left = [];
        update();
    }
    document.addEventListener('mousedown', () => { pressed = true; }, true);
    const release = () => { pressed = false; settle(); };
    document.addEventListener('mouseup', release, true);
    document.addEventListener('dragend', release, true);    // dragging text ends without a mouseup
    addEventListener('blur', release);

    DATES.forEach(id => {
        $(id).addEventListener('input', event => { lastDate = id; assistDate(event); update(); });
        $(id).addEventListener('blur', () => leave(id));
        // Read the whole pasted text, spaces, weekday and all
        $(id).addEventListener('paste', event => {
            const date = Calc.parseDate(event.clipboardData?.getData('text'));
            if (!date) return;
            event.preventDefault();
            setDate(id, date);
        });
        $(id).addEventListener('keydown', event => {
            const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
            const date = step && Calc.parseDate($(id).value);
            if (!date) return;
            event.preventDefault();
            setDate(id, Calc.addDays(date, step));
        });
    });
    function setDate(id, date) {
        lastDate = id;
        $(id).value = Calc.toUS(date);
        update();
    }
    ['weight', 'distance'].forEach(id => {
        $(id).addEventListener('input', () => update());
        $(id).addEventListener('blur', () => leave(id));
    });

    // Clicking or tapping a box selects what is in it, so typing replaces the old value
    FIELDS.forEach(id => {
        let fresh = false;
        $(id).addEventListener('pointerdown', () => { fresh = document.activeElement !== $(id) || committed; });
        $(id).addEventListener('click', () => {
            if (fresh && $(id).selectionStart === $(id).selectionEnd) $(id).setSelectionRange(0, $(id).value.length);
            fresh = false;
        });
    });


    /* ---------- Alaska, Calculate, Clear ---------- */

    function setAlaska(on) {
        $('alaska-toggle').setAttribute('aria-checked', on);
        body.dataset.alaska = on ? 'on' : 'off';
        $('lamp-alaska').dataset.on = on;
        regions.forEach(radio => { radio.tabIndex = on ? 0 : -1; });
        unknownAlaska = '';
        update();
    }
    $('alaska-toggle').addEventListener('click', () => setAlaska(!alaskaOn()));
    // Pressing a location while Alaska is off turns it on
    regions.forEach(radio => ['click', 'change'].forEach(type => radio.addEventListener(type, () => setAlaska(true))));

    // On a phone the date or its warnings can be off screen or behind the Copy bar
    function showAnswer(smooth) {
        const top = document.querySelector('.hero').getBoundingClientRect().top;
        const needed = [$('notes').hidden ? document.querySelector('.hero') : $('notes'), ...(Look.theme().inView ? document.querySelectorAll(Look.theme().inView) : [])];
        const bottom = Math.max(...needed.map(el => el.getBoundingClientRect().bottom));
        const limit = innerWidth < 960 ? document.querySelector('.deck').getBoundingClientRect().top : innerHeight;
        if (top < 0 || bottom > limit) document.querySelector('.crt').scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
    }

    function commit() {
        DATES.forEach(tidyDate);
        const focused = document.activeElement;
        if (update({ all: true, reveal: true })) {
            if (touch.matches && FIELDS.includes(focused.id)) focused.blur();   // puts the phone keyboard away
            committed = true;
            showAnswer(Look.moving());
        } else if (!focused?.closest?.('.field.bad')) {
            document.querySelector('.field.bad input')?.focus();
        }
        return result;
    }
    $('calculate').addEventListener('click', commit);

    let cleared = null;     // what Clear removed, for Undo
    $('reset').addEventListener('click', () => {
        if (FIELDS.some(id => $(id).value)) cleared = { values: FIELDS.map(id => $(id).value), alaska: alaskaOn(), region: regions.findIndex(r => r.checked) };
        FIELDS.forEach(id => { $(id).value = ''; showError(id, null); });
        regions[0].checked = true;
        // A link's details leave the address too, so a refresh doesn't bring them back
        try { if (location.search) history.replaceState(null, '', location.pathname); } catch { /* not allowed for local files */ }
        setAlaska(false);
        $('undo').hidden = !cleared;
        renderChecklist({});
        scrollTo({ top: 0 });
        if (!touch.matches) $('packDate').focus();
        say('Cleared. Ready for a new shipment.', 0);
    });
    $('undo').addEventListener('click', () => {
        FIELDS.forEach((id, i) => { $(id).value = cleared.values[i]; });
        regions[cleared.region].checked = true;
        $('undo').hidden = true;
        setAlaska(cleared.alaska);
        update({ all: true });
        if (!touch.matches) $('loadDate').focus();
        cleared = null;
    });


    /* Fills in a whole shipment and calculates, as a link does. Check RDDs opens its rows with this.
       `values`: packDate, loadDate, weight, distance, and alaska as in readForm. */
    function fill(values) {
        FIELDS.forEach(id => { $(id).value = values[id] || ''; });
        const region = regions.findIndex(radio => radio.value === values.alaska);
        regions[Math.max(0, region)].checked = true;
        lastDate = 'loadDate';
        $('undo').hidden = true;
        replying = copied = false;      // the shipment before it can have the same dates
        setAlaska(region >= 0);
        if (!commit()) return;      // the box with the problem has the focus
        const date = $('delivery-date');
        date.tabIndex = -1;
        date.focus({ preventScroll: true });
        date.addEventListener('blur', () => date.removeAttribute('tabindex'), { once: true });
    }


    /* ---------- Keyboard ----------
       Enter: calculate.  Ctrl+Enter: calculate and copy.  Alt+1 to Alt+6: message type.
       Ctrl+C copies the message when nothing is selected. */

    document.addEventListener('keydown', event => {
        if (event.repeat || event.defaultPrevented || event.isComposing) return;
        if (document.querySelector('dialog[open]') || !$('calendar').hidden) return;
        const command = event.ctrlKey || event.metaKey;

        if (event.key === 'Enter' && command) {
            event.preventDefault();
            if (commit()) copy();
        } else if (event.key === 'Enter') {
            if (event.target.closest?.('button:not(#alaska-toggle), select, textarea, a')) return;
            event.preventDefault();
            commit();
        } else if (event.altKey && !command && !event.getModifierState('AltGraph') && /^(Digit|Numpad)[1-9]$/.test(event.code)) {
            const message = MESSAGES[event.code.at(-1) - 1];
            if (message) { event.preventDefault(); chooseType(message.id); }
        } else if (command && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'c' && (messageText || DATES.some(halfTypedYear))) {
            const el = event.target;
            const selected = 'selectionStart' in el && el.tagName === 'INPUT' && el.type === 'text' ? el.selectionStart !== el.selectionEnd : !getSelection().isCollapsed;
            if (!selected) { event.preventDefault(); if (messageText || commit()) copy(); }
        }
    });


    /* ---------- Start-up ---------- */

    $('source').textContent = TRANSIT.source;
    const word = name => (params.get(name) || '').trim().toLowerCase();
    const linkedType = word('format');
    setType(MESSAGES[0].id);
    setType(MESSAGES.some(m => m.id === linkedType) ? linkedType : Look.store.get('rddFormat'));

    // The start-up text plays on the glass only: every control works from the first moment
    const boot = document.querySelector('.boot-sequence');
    function endBoot() {
        if (boot.hidden) return;
        boot.hidden = true;
        body.classList.remove('booting');
        document.removeEventListener('keydown', skipBoot, true);
        document.removeEventListener('pointerdown', endBoot, true);
    }
    function skipBoot(event) {
        if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
        endBoot();
        // Digits still reach the box and Tab still moves. Any other key only skips.
        if (!/^\d$/.test(event.key) && event.key !== 'Tab' && !event.ctrlKey && !event.metaKey) { event.preventDefault(); event.stopPropagation(); }
    }
    function startBoot() {
        boot.hidden = false;
        body.classList.add('booting');
        document.addEventListener('keydown', skipBoot, true);
        document.addEventListener('pointerdown', endBoot, true);
        setTimeout(endBoot, Look.moving() ? 2600 : 1200);
        // On a very short screen the start-up lines would be hidden behind the keys. Skip them
        const title = [...boot.querySelectorAll('.boot-title')].find(line => line.offsetParent);
        if (title && title.getBoundingClientRect().bottom > document.querySelector('.deck').getBoundingClientRect().top && innerWidth < 960) endBoot();
    }

    function start() {
        Art.start();
        const linked = FIELDS.filter(id => params.has(id));
        linked.forEach(id => { $(id).value = params.get(id).trim(); });
        // What spreadsheets send for an empty pack date cell
        if (/^(0|1900-01-00|1899-12-30|#?n\/a)$/i.test($('packDate').value)) $('packDate').value = '';
        const region = word('alaska');
        const linkedRegion = regions.find(radio => radio.value === region);
        if (linkedRegion) linkedRegion.checked = true;
        setAlaska(Boolean(linkedRegion));
        if (!linkedRegion && !['', 'off', 'no', 'none', 'false', '0'].includes(region)) unknownAlaska = region.slice(0, 20);
        if (linked.length) {
            DATES.forEach(tidyDate);
            if (update({ all: true })) showAnswer(false);
            return;
        }
        update();       // browsers can put old text back on reload, so show whatever is there
        if (Look.now.boot) startBoot();
        if (!touch.matches) $('packDate').focus();
    }

    return {
        BLANKS, WORDINGS, ownWording, loadWording, messageFor, chooseType, renderMessage, readForm, setDate, fill, writeClipboard, start,
        type: shownType,            // what the message box shows: one of the six types, or the reply to the agent
        // Something else is on the clipboard now, such as the list from Check RDDs
        forgetCopy: () => { endCopied(); renderCopy(); },
        // Settings shows the reply while its wording is edited. Afterwards it only stays if it was just copied
        endReply: () => { if (replying && !copied) { replying = false; renderMessage(); } },
        answer: () => result,
        refreshLead: () => { if (!result) renderChecklist(); },      // the line's wording can differ by theme
        isTouch: () => touch.matches
    };
})();
