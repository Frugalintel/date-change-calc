/* SETTINGS PANEL
   Theme and its own options, display, and message wording.
   Changes show at once and are saved in this browser. */
(() => {
    const dialog = $('settings');

    /* ---------- Themes ---------- */

    // Themes that share a card: Wasteland stands under Video games
    const cardOf = theme => theme.card || theme.id;
    THEMES.filter(theme => !theme.card).forEach(({ id, name }) => {
        const button = makeButton('theme-card');
        button.dataset.card = id;
        button.append(make('i'), make('span', '', name));
        button.addEventListener('click', () => {
            Look.change({ theme: id });
            App.refreshLead();
            build();
            draw();
        });
        $('themes').append(button);
    });


    /* ---------- The chosen theme's options, built from the list in themes.js ---------- */

    let redraw = [];        // one function per control, to show its current value
    let ids = 0;
    function titled(name) {
        const box = make('div', 'option');
        const title = make('h3', '', name);
        title.id = `option-${++ids}`;
        const row = make('div');
        row.setAttribute('role', 'group');
        row.setAttribute('aria-labelledby', title.id);
        box.append(title, row);
        return [box, row];
    }
    const press = (button, on) => button.setAttribute('aria-pressed', on);
    const choose = values => {
        const last = Look.theme();
        Look.changeOptions(values);
        if (Look.theme() !== last) App.refreshLead();       // the row Style under Video games changes the theme
        draw();
    };

    const BUILD = {
        presets(o) {
            const [box, row] = titled(o.name);
            row.className = 'presets';
            o.list.forEach(([name, values]) => {
                const button = makeButton('preset');
                const swatch = make('i');
                swatch.style.setProperty('--swatch', o.swatch(values));
                button.append(swatch, make('span', '', name));
                button.addEventListener('click', () => choose(values));
                redraw.push(now => press(button, Object.keys(values).every(key => values[key] === now[key])));
                row.append(button);
            });
            return box;
        },
        slider(o) {
            const box = make('div', o.rainbow ? 'slider hue' : 'slider');
            const label = make('label', '', o.name);
            const input = Object.assign(make('input'), { type: 'range', id: `opt-${o.key}`, min: o.min, max: o.max });
            const output = make('output');
            label.htmlFor = input.id;
            input.addEventListener('input', () => choose({ [o.key]: Number(input.value) }));
            redraw.push(now => { input.value = now[o.key]; output.textContent = Math.round(now[o.key]); });
            box.append(label, input, output);
            return box;
        },
        choice(o) {
            const [box, row] = titled(o.name);
            row.className = o.paint ? 'finishes' : o.picture ? 'pictures' : o.swatch ? 'segments swatches' : 'segments';
            // The headings inside say enough, and leave room to see what comes after without scrolling
            if (o.heading) { row.classList.add('sorted'); box.firstChild.className = 'vh'; }
            let heading, column = row;
            o.list.forEach(([value, name], i) => {
                if (o.heading && o.heading(value) !== heading) {
                    column = make('div');
                    column.append(make('h4', '', heading = o.heading(value)));
                    row.append(column);
                }
                const button = makeButton('choice-key', name);
                if (o.paint) {
                    const paint = make('i');
                    if (i) paint.dataset[o.data] = value; else paint.style.setProperty('--case', Look.defaultPaint);
                    button.prepend(paint);
                }
                if (o.picture) {
                    const picture = make('i');
                    // It can depend on another choice. The next one shows when it is here, so that nothing blinks
                    let url;
                    const show = now => {
                        const last = url;
                        if ((url = o.picture(value, now)) === last) return;
                        const put = () => { picture.style.backgroundImage = `url("${url}")`; };
                        if (last) Object.assign(new Image(), { src: url }).decode().then(put, put); else put();
                    };
                    show(Look.options());
                    redraw.push(show);
                    button.prepend(picture);
                }
                if (o.swatch) {
                    const strip = make('i');
                    strip.style.backgroundImage = `linear-gradient(90deg, ${o.swatch(value)})`;
                    button.prepend(strip);
                }
                button.addEventListener('click', () => choose({ [o.key]: value }));
                redraw.push(now => press(button, now[o.key] === value));
                column.append(button);
            });
            if (o.hint) box.append(make('p', 'hint', o.hint));
            // Something to know for now, such as that Alaska has a weather of its own
            const note = o.note?.();
            if (note) {
                const line = make('p', 'hint', note);
                line.id = `option-${++ids}`;
                row.setAttribute('aria-describedby', line.id);
                box.append(line);
            }
            return box;
        },
        switch(o) {
            const box = make('div', 'choice');
            const name = make('span', '', o.name);
            name.id = `option-${++ids}`;
            const button = makeButton('flip');
            button.id = `opt-${o.key}`;
            button.setAttribute('role', 'switch');
            button.setAttribute('aria-labelledby', name.id);
            button.addEventListener('click', () => choose({ [o.key]: !Look.options()[o.key] }));
            redraw.push(now => flip(button, now[o.key]));
            box.append(name, button);
            return box;
        },
        group(o) {
            const box = make('details', 'group');
            box.append(make('summary', '', o.name), ...o.options.map(inner => BUILD[inner.type](inner)));
            return box;
        }
    };
    let members = [];       // the chosen theme, and any that share its card
    function build() {
        redraw = [];
        const card = cardOf(Look.theme());
        members = [THEMES.find(theme => theme.id === card), ...THEMES.filter(theme => theme.card === card)];       // the row Style first
        const options = members.flatMap(theme => theme.card ? theme.options.map(o => ({ ...o, when: () => Look.theme() === theme })) : theme.options.map(o => o.when ? { ...o, when: now => Look.theme() === theme && o.when(now) } : o));
        $('theme-options-title').textContent = `${members[0].name} options`;
        $('theme-options').replaceChildren(...options.map(o => {
            const box = BUILD[o.type](o);
            if (o.when) redraw.push(now => { box.hidden = !o.when(now); });
            return box;
        }));
    }


    /* ---------- Display: shared by every theme ---------- */

    const flip = (button, on) => { button.setAttribute('aria-checked', on); button.textContent = on ? 'On' : 'Off'; };
    Look.SIZES.forEach(([value, name]) => {
        const button = makeButton('choice-key', name);
        button.dataset.value = value;
        button.addEventListener('click', () => { Look.change({ size: value }); draw(); });
        $('text-size').append(button);
    });
    const SWITCHES = { 'set-motion': 'motion', 'set-boot': 'boot' };
    for (const id in SWITCHES) $(id).addEventListener('click', () => { Look.change({ [SWITCHES[id]]: !Look.now[SWITCHES[id]] }); draw(); });
    $('look-restore').addEventListener('click', () => { Look.resetOptions(); draw(); });

    function draw() {
        const values = Object.assign({}, ...members.map(theme => Look.now[theme.id]));
        redraw.forEach(show => show(values));
        [...$('themes').children].forEach(b => press(b, b.dataset.card === cardOf(Look.theme())));
        [...$('text-size').children].forEach(b => press(b, b.dataset.value === Look.now.size));
        for (const id in SWITCHES) flip($(id), Look.now[SWITCHES[id]]);
        $('reduced-hint').hidden = !Look.reduced();
        const still = Look.theme().still, words = typeof still === 'function' ? still(Look.options()) : still;
        $('still-hint').textContent = words || '';
        $('still-hint').hidden = Look.moving() || !words;
        drawStatus();
        $('saved-note').textContent = Look.canSave ? 'Saved on this device' : 'This browser is blocking saved settings';
    }
    // Only a style that takes a while to load gets a line about it, so the panel doesn't jump
    const STATUS = { loading: 'Loading this style.', failed: 'This style did not load, so the page is plain. Check your connection, then pick the style again.' };
    let slow;
    function drawStatus() {
        clearTimeout(slow);
        const status = Art.status(), show = () => { $('style-status').hidden = !status; $('style-status').textContent = STATUS[status] || ''; };
        if (status === 'loading' && $('style-status').hidden) slow = setTimeout(show, 600); else show();
    }
    document.addEventListener('look', () => { if (dialog.open) drawStatus(); });


    /* ---------- Message wording ---------- */

    const { ownWording, WORDINGS } = App;
    const text = $('edit-text'), noPack = $('edit-nopack');
    let box = text;     // where the date buttons insert
    WORDINGS.forEach(m => {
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
            b.setAttribute('aria-pressed', WORDINGS[i].id === App.type());
            b.classList.toggle('edited', WORDINGS[i].id in ownWording);
        });
    }
    function saveWording() {
        const original = WORDINGS.find(m => m.id === App.type());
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
        document.dispatchEvent(new Event('wording'));      // for the mini window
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
        $('look-restore').hidden = tab !== $('tab-theme');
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
        build();
        draw();
        drawEditor();
        if (tab) showTab(tab);
        dialog.showModal();
    }
    $('settings-open').addEventListener('click', () => open());
    $('edit-wording').addEventListener('click', () => open($('tab-messages')));
    $('settings-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => App.endReply());
    // A click outside the panel closes it
    dialog.addEventListener('pointerdown', event => {
        const edge = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < edge.left || event.clientX > edge.right || event.clientY < edge.top || event.clientY > edge.bottom)) dialog.close();
    });
})();

App.start();
