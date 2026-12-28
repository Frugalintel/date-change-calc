/* SETTINGS PANEL
   Colour, screen and message wording. Changes show at once and are saved in this browser. */
(() => {
    const dialog = $('settings');

    /* ---------- Colour and screen ---------- */

    Look.PRESETS.forEach(({ name, ...color }) => {
        const button = makeButton('preset');
        const swatch = make('i');
        swatch.style.setProperty('--swatch', `hsl(${color.hue} ${color.saturation}% ${color.lightness}%)`);
        button.append(swatch, make('span', '', name));
        button.addEventListener('click', () => change(color));
        $('presets').append(button);
    });
    const choices = (host, list, key) => list.forEach(([value, name]) => {
        const button = makeButton('choice-key', name);
        button.dataset.value = value;
        if (key === 'finish') {
            const paint = make('i');
            if (value === Look.FINISHES[0][0]) paint.style.setProperty('--case', Look.defaultPaint);
            else paint.dataset.finish = value;
            button.prepend(paint);
        }
        button.addEventListener('click', () => change({ [key]: value }));
        host.append(button);
    });
    choices($('finishes'), Look.FINISHES, 'finish');
    choices($('text-size'), Look.SIZES, 'size');

    const SLIDERS = { hue: 'hue', saturation: 'saturation', lightness: 'lightness', glow: 'glow', 'scanline-intensity': 'scanlines' };
    const SWITCHES = { 'set-motion': 'motion', 'set-boot': 'boot' };
    for (const id in SLIDERS) $(id).addEventListener('input', () => change({ [SLIDERS[id]]: Number($(id).value) }));
    for (const id in SWITCHES) $(id).addEventListener('click', () => change({ [SWITCHES[id]]: !Look.now[SWITCHES[id]] }));
    $('look-restore').addEventListener('click', () => { Look.restore(); draw(); });

    function change(values) { Look.change(values); draw(); }

    function draw() {
        const now = Look.now;
        for (const id in SLIDERS) {
            $(id).value = now[SLIDERS[id]];
            $(id).nextElementSibling.textContent = Math.round(now[SLIDERS[id]]);
        }
        for (const id in SWITCHES) {
            $(id).setAttribute('aria-checked', now[SWITCHES[id]]);
            $(id).textContent = now[SWITCHES[id]] ? 'On' : 'Off';
        }
        Look.PRESETS.forEach((p, i) => $('presets').children[i].setAttribute('aria-pressed', ['hue', 'saturation', 'lightness'].every(key => p[key] === now[key])));
        [...$('finishes').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.value === now.finish));
        [...$('text-size').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.value === now.size));
        $('reduced-hint').hidden = !Look.reduced();
        $('saved-note').textContent = Look.canSave ? 'Saved on this device' : 'This browser is blocking saved settings';
    }


    /* ---------- Message wording ---------- */

    const { ownWording } = App;
    const text = $('edit-text'), noPack = $('edit-nopack');
    let box = text;     // where the date buttons insert
    MESSAGES.forEach(m => {
        const button = makeButton('choice-key', m.name);
        button.addEventListener('click', () => { App.chooseType(m.id); drawEditor(); });
        $('edit-types').append(button);
    });
    [['pack', 'Pack date'], ['load', 'Pickup date'], ['rdd', 'RDD'], ['earliest', 'Earliest'], ['latest', 'Latest'], ['days', 'Transit days']].forEach(([key, name]) => {
        const button = makeButton('chip', name);
        button.dataset.word = key;
        button.setAttribute('aria-label', `Insert ${name}`);
        button.addEventListener('click', () => {
            box.setRangeText(`{${key}}`, box.selectionStart, box.selectionEnd, 'end');
            box.focus();
            saveWording();
        });
        $('chips').append(button);
    });

    function drawEditor() {
        const message = App.messageFor(App.type());
        text.value = message.text;
        noPack.value = message.textNoPack ?? '';
        drawHint();
    }
    function drawHint() {
        const edited = App.type() in ownWording;
        const unknown = [...new Set((text.value + noPack.value).match(/\{\w*\}?/g) || [])].filter(word => !word.endsWith('}') || !Object.hasOwn(App.BLANKS, word.slice(1, -1)));
        const strayPack = noPack.value.includes('{pack}');
        $('chips').querySelector('[data-word="pack"]').disabled = box === noPack;
        $('edit-hint').classList.toggle('warn', unknown.length > 0 || strayPack);
        $('edit-hint').textContent = strayPack ? 'Take {pack} out of the lower box. It is only used when there is no pack date.'
            : unknown.length ? `${unknown.join(' ')} will be copied as written. Use the buttons to insert dates.`
            : edited ? (Look.canSave ? 'Your own wording is saved and in use.' : 'In use until this page is closed.') : 'Words in braces are replaced with your dates.';
        $('edit-restore').disabled = !edited;
        [...$('edit-types').children].forEach((b, i) => {
            b.setAttribute('aria-pressed', MESSAGES[i].id === App.type());
            b.classList.toggle('edited', MESSAGES[i].id in ownWording);
        });
    }
    function saveWording() {
        const original = MESSAGES.find(m => m.id === App.type());
        const own = { text: text.value, textNoPack: noPack.value.trim() ? noPack.value : null };
        store(original.id, own.text === original.text && own.textNoPack === (original.textNoPack ?? null) ? null : own);
    }
    // Changes one message only, so wording saved in another open tab is kept
    function store(id, own) {
        if (Look.canSave) App.loadWording();
        if (own) ownWording[id] = own; else delete ownWording[id];
        if (Object.keys(ownWording).length) Look.store.set('rddMessages', JSON.stringify(ownWording));
        else Look.store.remove('rddMessages');
        drawHint();
        App.renderMessage();
    }
    [text, noPack].forEach(area => {
        area.addEventListener('input', saveWording);
        area.addEventListener('focus', () => { box = area; drawHint(); });
    });
    $('edit-restore').addEventListener('click', () => {
        store(App.type(), null);
        drawEditor();
        text.focus();
    });


    /* ---------- Opening, closing and tabs ---------- */

    const tabs = [...dialog.querySelectorAll('[role="tab"]')];
    function showTab(tab, focus) {
        tabs.forEach(t => {
            t.setAttribute('aria-selected', t === tab);
            t.tabIndex = t === tab ? 0 : -1;
            $(t.getAttribute('aria-controls')).hidden = t !== tab;
        });
        if (focus) tab.focus();
    }
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => showTab(tab));
        tab.addEventListener('keydown', event => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
            if (step) showTab(tabs[(i + step + tabs.length) % tabs.length], true);
        });
    });
    function open(tab) {
        draw();
        drawEditor();
        if (tab) showTab(tab);
        dialog.showModal();
    }
    $('settings-open').addEventListener('click', () => open());
    $('edit-wording').addEventListener('click', () => open($('tab-messages')));
    $('settings-close').addEventListener('click', () => dialog.close());
    // A click outside the panel closes it
    dialog.addEventListener('pointerdown', event => {
        const edge = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < edge.left || event.clientX > edge.right || event.clientY < edge.top || event.clientY > edge.bottom)) dialog.close();
    });
})();

App.start();
