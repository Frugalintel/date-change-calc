/* CALCULATOR RULES
   No page code in here: dates and numbers in, answers out.
   Reads TRANSIT, EXTRA_HOLIDAYS and MESSAGES from the data folder. */
const Calc = (() => {
    const pad = n => String(n).padStart(2, '0');
    const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const toUS = d => `${pad(d.getMonth() + 1)}/${pad(d.getDate())}/${d.getFullYear()}`;
    const toLong = d => d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

    // Leaves just the date from "Wed 7/15/2026", "7/15/2026 12:00 AM" or "2026-07-15T00:00"
    const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const bareDate = value => String(value ?? '').trim()
        .replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?\s+/i, '')
        .replace(/[T\s,]+\d{1,2}:\d{2}.*$/i, '');

    // Accepts 7/15/2026, 7/15/26, 07-15-2026, 07152026, 2026-07-15, 20260715, July 15, 2026
    // and 15 Jul 2026. Returns a Date or null.
    function parseDate(value) {
        const text = bareDate(value);
        const monthNumber = word => MONTHS.indexOf(word.slice(0, 3).toLowerCase()) + 1;
        let y, m, d, match;
        if ((match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(text))) [, y, m, d] = match;
        else if ((match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(text))) [, m, d, y] = match;
        else if ((match = /^(20\d{2})(\d{2})(\d{2})$/.exec(text))) [, y, m, d] = match;
        else if ((match = /^(\d{2})(\d{2})(\d{4}|\d{2})$/.exec(text))) [, m, d, y] = match;
        else if ((match = /^([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/i.exec(text))) { [, m, d, y] = match; m = monthNumber(m); }
        else if ((match = /^(\d{1,2})[\s-]([a-z]{3,9})\.?,?[\s-](\d{4}|\d{2})$/i.exec(text))) { [, d, m, y] = match; m = monthNumber(m); }
        else return null;
        y = Number(y);
        if (y < 100) y += 2000;
        if (y < 2000 || y > 2099) return null;
        const date = new Date(y, m - 1, d);
        return m >= 1 && date.getMonth() === m - 1 && date.getDate() === Number(d) ? date : null;
    }

    // "7/15", "0715" or "July 15": a day with no year
    const isMissingYear = value => /^(\d{1,2}[/.-]\d{1,2}[/.-]?|(0[1-9]|1[0-2])[0-3]\d|[a-z]{3,9}\.?\s+\d{1,2})$/i.test(bareDate(value));

    // Accepts 6000, "6,000", "6,000 lbs", "1200 miles" and 250.5 (rounded to a whole number).
    // Returns NaN if it isn't a number.
    function parseNumber(value) {
        const text = String(value ?? '').replace(/(lbs?|pounds?|mi|miles?)\.?\s*$/i, '').replace(/[,\s]/g, '');
        return /^\d+(\.\d+)?$/.test(text) ? Math.round(Number(text)) : NaN;
    }

    // --- Holidays ---
    const nthWeekday = (y, month, weekday, n) => {
        const first = new Date(y, month, 1);
        return new Date(y, month, 1 + ((weekday - first.getDay() + 7) % 7) + 7 * (n - 1));
    };
    const lastMonday = (y, month) => {
        const last = new Date(y, month + 1, 0);
        return addDays(last, -((last.getDay() + 6) % 7));
    };
    const observed = d => d.getDay() === 6 ? addDays(d, -1) : d.getDay() === 0 ? addDays(d, 1) : d;

    const cache = {};
    function holidaysFor(year) {
        if (cache[year]) return cache[year];
        const list = {};
        const add = (date, name) => { if (date.getFullYear() === year) list[toISO(date)] = name; };
        add(observed(new Date(year, 0, 1)), "New Year's Day");
        add(nthWeekday(year, 0, 1, 3), 'Martin Luther King Jr. Day');
        add(nthWeekday(year, 1, 1, 3), "Presidents' Day");
        add(lastMonday(year, 4), 'Memorial Day');
        add(observed(new Date(year, 5, 19)), 'Juneteenth');
        add(observed(new Date(year, 6, 4)), 'Independence Day');
        add(nthWeekday(year, 8, 1, 1), 'Labor Day');
        add(nthWeekday(year, 9, 1, 2), 'Columbus Day');
        add(observed(new Date(year, 10, 11)), 'Veterans Day');
        add(nthWeekday(year, 10, 4, 4), 'Thanksgiving Day');
        add(observed(new Date(year, 11, 25)), 'Christmas Day');
        // New Year's Day on a Saturday is observed on December 31 of the year before
        add(observed(new Date(year + 1, 0, 1)), "New Year's Day");
        return (cache[year] = list);
    }

    const closures = EXTRA_HOLIDAYS.map(text => ({ text, date: parseDate(text) }));
    const closureDays = closures.filter(c => c.date).map(c => toISO(c.date));
    const badClosures = closures.filter(c => !c.date).map(c => c.text);     // look.js points these out
    const holidayName = d => holidaysFor(d.getFullYear())[toISO(d)] || (closureDays.includes(toISO(d)) ? 'Closure day' : null);

    // Why a date isn't a business day ("Saturday", "Labor Day"), or null if it is one
    function nonBusinessReason(d) {
        if (d.getDay() === 6) return 'Saturday';
        if (d.getDay() === 0) return 'Sunday';
        return holidayName(d);
    }

    // --- Lookup ---
    const isPeak = d => { const md = toISO(d).slice(5); return md >= TRANSIT.peak.start && md <= TRANSIT.peak.end; };

    function transitDays(weight, miles) {
        const row = TRANSIT.rows.find(r => miles <= r.miles);
        return row ? row.days[TRANSIT.weightBands.findLastIndex(min => weight >= min)] : null;
    }

    /* input: { pack, load, weight, distance, alaska: 'off' | 'standard' | 'remote' }
       Returns { errors: { fieldName: message } } or the full result. */
    function calculate(input) {
        const errors = {};
        const load = parseDate(input.load);
        const pack = parseDate(input.pack);
        const weight = parseNumber(input.weight);
        const distance = parseNumber(input.distance);
        const maxMiles = TRANSIT.rows.at(-1).miles;

        const addYear = 'Add the year, like 7/15/2026';
        if (!load) errors.loadDate = !String(input.load ?? '').trim() ? 'Enter the pickup date' : isMissingYear(input.load) ? addYear : 'Enter a valid pickup date';
        if (String(input.pack ?? '').trim() && !pack) errors.packDate = isMissingYear(input.pack) ? addYear : 'Enter a valid pack date, or clear it';
        if (!(weight > 0)) errors.weight = 'Enter the weight in pounds';
        if (!(distance > 0)) errors.distance = 'Enter the distance in miles';
        else if (distance > maxMiles) errors.distance = `The guide stops at ${maxMiles.toLocaleString('en-US')} miles`;
        if (pack && load && load < pack) errors.loadDate = 'Pickup is before the pack date';
        if (Object.keys(errors).length) return { errors };

        const baseDays = transitDays(weight, distance);
        const portDays = TRANSIT.alaska[input.alaska] || 0;
        const days = baseDays + portDays;
        const rawRdd = addDays(load, days);
        let rdd = rawRdd;
        while (nonBusinessReason(rdd)) rdd = addDays(rdd, 1);

        return {
            errors: null, pack, load, weight, distance, baseDays, portDays, days, rawRdd, rdd,
            movedFrom: rdd > rawRdd ? nonBusinessReason(rawRdd) : null,
            loadNote: nonBusinessReason(load),
            peak: isPeak(load),
            earliest: addDays(load, -5),
            latest: addDays(load, 1)
        };
    }

    /* Fill in a message. `message` is an entry from MESSAGES, or the user's own version of one. */
    function fillMessage(message, result) {
        const values = {
            pack: result.pack ? toUS(result.pack) : null,
            load: toUS(result.load), rdd: toUS(result.rdd),
            earliest: toUS(result.earliest), latest: toUS(result.latest), days: result.days
        };
        let text = message.text;
        if (!values.pack) {
            text = message.textNoPack?.replaceAll('{pack}', '') ?? text.split('\n').filter(line => !line.includes('{pack}')).join('\n');
        }
        return text.replace(/\{(\w+)\}/g, (whole, key) => values[key] ?? whole);
    }

    return { calculate, fillMessage, parseDate, parseNumber, isPeak, nonBusinessReason, holidaysFor, badClosures, toISO, toUS, toLong, addDays };
})();
