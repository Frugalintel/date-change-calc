/* CALENDAR
   Opens from the button inside a date box. Weekends and holidays are marked, and moving over
   a pickup date shows what the RDD would be. */
(() => {
    const calendar = $('calendar');
    let field = null, day = null;       // which box it is for, and the highlighted day
    const same = (a, b) => Boolean(a && b && Calc.toISO(a) === Calc.toISO(b));
    const valueOf = id => Calc.parseDate($(id).value);
    const otherField = () => field === 'packDate' ? 'loadDate' : 'packDate';
    const opener = () => document.querySelector(`[data-calendar="${field}"]`);

    function open(id) {
        field = id;
        day = valueOf(id) || valueOf(otherField()) || new Date();
        calendar.hidden = false;
        opener().setAttribute('aria-expanded', 'true');
        calendar.setAttribute('aria-label', id === 'packDate' ? 'Choose the pack date' : 'Choose the pickup date');
        draw(true);
        place();
    }

    function close(focus) {
        if (calendar.hidden) return;
        calendar.hidden = true;
        opener().setAttribute('aria-expanded', 'false');
        if (focus) (App.isTouch() ? opener() : $(field)).focus();
    }

    // After a day is picked, a clear layer catches the second half of a double-click,
    // which would otherwise press whatever was under the calendar
    function shield() {
        const layer = make('div', 'shield');
        document.body.append(layer);
        setTimeout(() => layer.remove(), 450);
    }

    // Phones: the stylesheet pins it to the bottom. Desktop: beside the box, kept inside the window.
    function place() {
        const well = document.querySelector(`[data-field="${field}"] .well`);
        // Where the page is a picture, the box has no size of its own and its input lies on the painted one
        const box = (well.offsetHeight ? well : $(field)).getBoundingClientRect();
        const fitsBelow = box.bottom + 6 + calendar.offsetHeight < innerHeight;
        const x = fitsBelow ? box.left : box.right + 12;
        calendar.style.setProperty('--x', `${Math.max(8, Math.min(x, innerWidth - calendar.offsetWidth - 8))}px`);
        calendar.style.setProperty('--y', `${Math.max(8, Math.min(box.bottom + 6, innerHeight - calendar.offsetHeight - 8))}px`);
    }

    function moveMonth(n) {
        const last = new Date(day.getFullYear(), day.getMonth() + n + 1, 0).getDate();
        day = new Date(day.getFullYear(), day.getMonth() + n, Math.min(day.getDate(), last));
    }

    function draw(focusDay) {
        const y = day.getFullYear(), m = day.getMonth();
        const step = (name, label, n) => {
            const button = makeButton('key');
            button.setAttribute('aria-label', label);
            button.append(icon(name));
            button.addEventListener('click', () => { moveMonth(n); draw(); calendar.querySelector(`[aria-label="${label}"]`).focus(); });
            return button;
        };
        const title = make('strong', '', day.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }));
        title.setAttribute('aria-live', 'polite');
        const head = make('div', 'cal-head');
        head.append(step('left', 'Previous month', -1), title, step('right', 'Next month', 1));

        const grid = make('div', 'cal-grid');
        ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].forEach(name => {
            const cell = make('span', '', name);
            cell.setAttribute('aria-hidden', 'true');
            grid.append(cell);
        });
        const foot = make('p', 'cal-foot');
        const holidays = [];
        const count = new Date(y, m + 1, 0).getDate();
        for (let d = 1; d <= count; d++) {
            const date = new Date(y, m, d);
            const weekend = date.getDay() % 6 === 0;
            const holiday = Calc.holidaysFor(y)[Calc.toISO(date)] || (!weekend && Calc.nonBusinessReason(date));
            const button = makeButton('cal-day', d);
            if (d === 1) button.style.gridColumnStart = date.getDay() + 1;
            button.classList.toggle('weekend', weekend);
            button.classList.toggle('today', same(date, new Date()));
            button.classList.toggle('other', same(date, valueOf(otherField())));
            if (holiday) { button.classList.add('holiday'); holidays.push(`${d} ${holiday}`); }
            button.setAttribute('aria-pressed', same(date, valueOf(field)));
            button.setAttribute('aria-label', Calc.toLong(date) + (holiday ? `, ${holiday}` : ''));
            button.tabIndex = d === day.getDate() ? 0 : -1;
            button.addEventListener('click', () => { App.setDate(field, date); close(true); shield(); });
            ['pointerenter', 'focus'].forEach(type => button.addEventListener(type, () => preview(date)));
            grid.append(button);
        }
        const idle = holidays.length ? holidays.join(', ') : 'No federal holidays this month';
        foot.textContent = idle;
        grid.addEventListener('pointerleave', () => { foot.textContent = idle; });

        // "RDD would be ..." once there is a weight and distance
        function preview(date) {
            if (field !== 'loadDate') return;
            const answer = Calc.calculate({ ...App.readForm(), load: Calc.toISO(date) });
            foot.textContent = answer.errors ? idle : `RDD would be ${answer.rdd.toLocaleDateString('en-US', { weekday: 'short' })} ${Calc.toUS(answer.rdd)}`;
        }

        const done = makeButton('key', 'Close');
        done.addEventListener('click', () => close(true));
        const row = make('div', 'cal-bottom');
        row.append(foot, done);
        calendar.replaceChildren(head, grid, row);
        if (focusDay) calendar.querySelector('.cal-day[tabindex="0"]').focus();
    }

    document.querySelectorAll('[data-calendar]').forEach(button => button.addEventListener('click', () => {
        const again = !calendar.hidden && field === button.dataset.calendar;
        close();
        if (!again) open(button.dataset.calendar);
    }));
    calendar.addEventListener('keydown', event => {
        if (event.key === 'Tab') {      // Tab goes round inside the calendar
            const stops = [...calendar.querySelectorAll('button:not([tabindex="-1"])')];
            const next = stops.indexOf(event.target) + (event.shiftKey ? -1 : 1);
            event.preventDefault();
            return stops[(next + stops.length) % stops.length].focus();
        }
        if (!event.target.classList.contains('cal-day')) return;
        const days = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
        const months = { PageUp: -1, PageDown: 1 }[event.key];
        if (!days && !months) return;
        event.preventDefault();
        if (days) day = Calc.addDays(day, days); else moveMonth(months);
        draw(true);
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !calendar.hidden) { event.preventDefault(); close(true); }
    });
    document.addEventListener('pointerdown', event => {
        if (!event.target.closest('.calendar, [data-calendar]')) close();
    });
    calendar.addEventListener('focusout', event => {
        if (event.relatedTarget && !event.relatedTarget.closest('.calendar, [data-calendar]')) close();
    });
    addEventListener('resize', () => { if (!calendar.hidden) place(); });
})();
