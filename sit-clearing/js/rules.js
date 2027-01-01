/* THE RULES
   Decides, for one sheet, which checkpoints are done, which can't be done yet and what comes next.
   Nothing here touches the page. The words are in data/steps.js.

   Each checkpoint can have:
     shown   whether it belongs on this sheet at all (always, if left out)
     done    whether it is finished
     needs   what has to happen first. Text is shown beside the box; true only holds the box back
     waits   true when someone else has to act, so the sheet moves on to the next thing that can be done */
const Rules = (() => {

    // 4200, 4,200 and "4200 lbs" are all 4200. Anything else isn't a weight.
    function weight(text) {
        const digits = String(text ?? '').trim().replace(/\s*(lbs?\.?|pounds?)$/i, '').replace(/[,\s]/g, '');
        return /^\d{1,6}$/.test(digits) && Number(digits) > 0 ? Number(digits) : null;
    }

    const isSplit = s => s.weightIn === 'yes' && s.load === 'split';
    const needsCorrection = s => isSplit(s) && s.allPortions === 'no' && !s.corrected;

    // DPS takes an arrival only with the weight entered, and for a split also the net weight of the portion
    function weightMissing(s) {
        if (s.weightIn !== 'yes') return 'The weight has to be entered first';
        if (!s.load) return 'Choose whole or split first';
        if (s.load === 'whole') return weight(s.wholeWeight) ? '' : 'Fill in the weight of the whole first';
        if (!s.allPortions) return 'Check that the weight includes all portions first';
        if (needsCorrection(s)) return 'The weight has to be corrected first';
        return weight(s.portionWeight) ? '' : 'Fill in the net weight of the portion first';
    }

    function offloadHeld(s) {
        if (!s.daCorrect || !s.daApproved) return 'Check the DA first';
        if (!s.reweigh) return 'Answer the reweigh question first';
        if (s.reweigh === 'yes' && !weight(s.heavyWeight)) return 'The heavy weight has to be in first';
        return '';
    }

    const RULES = {
        arrived:       { done: s => s.arrived, waits: () => true },

        weightIn:      { done: s => s.weightIn === 'yes', waits: s => s.weightIn === 'no' },
        load:          { done: s => Boolean(s.load) },
        wholeWeight:   { done: s => Boolean(weight(s.wholeWeight)), shown: s => s.weightIn === 'yes' && s.load === 'whole' },
        allPortions:   { done: s => Boolean(s.allPortions), shown: isSplit },
        flagged:       { done: s => s.flagged, shown: s => isSplit(s) && s.allPortions === 'no' },
        corrected:     { done: s => s.corrected, shown: s => isSplit(s) && s.allPortions === 'no', needs: s => !s.flagged, waits: () => true },
        portionWeight: { done: s => Boolean(weight(s.portionWeight)), shown: s => isSplit(s) && Boolean(s.allPortions) && !needsCorrection(s) },

        daCorrect:     { done: s => s.daCorrect },
        daApproved:    { done: s => s.daApproved },

        // These two remember whether it was a whole or a split. If that answer changes, they have to be done again.
        toldService:   { done: s => Boolean(s.load) && s.toldService === s.load, needs: s => s.load ? '' : 'Choose whole or split first' },
        arrivedDps:    { done: s => Boolean(s.load) && s.arrivedDps === s.load, needs: s => weightMissing(s) || (s.offload ? '' : 'Authorize the offload first') },

        reweigh:       { done: s => Boolean(s.reweigh) },
        advised:       { done: s => s.advised, shown: s => s.reweigh === 'yes' },
        asked:         { done: s => s.asked, shown: s => s.reweigh === 'yes', needs: s => !s.advised },
        heavyWeight:   { done: s => Boolean(weight(s.heavyWeight)), shown: s => s.reweigh === 'yes', needs: s => !s.asked, waits: () => true },

        offload:       { done: s => s.offload, needs: offloadHeld },

        submitted:     { done: s => s.submitted, needs: s => !RULES.arrivedDps.done(s) },
        pend:          { done: s => s.pend, needs: s => !s.submitted },
        approved:      { done: s => s.approved, needs: s => !s.pend, waits: () => true }
    };
    const REMEMBERS_LOAD = ['toldService', 'arrivedDps'];

    const CHECKS = STEPS.flatMap(step => step.checks);

    // A new sheet, with every checkpoint still open. Also puts right what a damaged or older saved sheet lacks.
    function sheet(saved) {
        const s = { id: saved.id, name: saved.name, added: saved.added };
        CHECKS.forEach(({ id, kind, options }) => {
            const value = saved[id];
            if (REMEMBERS_LOAD.includes(id)) s[id] = ['whole', 'split'].includes(value) ? value : '';
            else if (kind === 'box') s[id] = value === true;
            else if (kind === 'choice') s[id] = Object.hasOwn(options, value ?? '') ? value : '';
            else s[id] = typeof value === 'string' ? value : '';
        });
        return s;
    }

    // Each checkpoint is hidden, done, held, waiting or open. The first open one is what to do next.
    function read(s) {
        const checks = {};
        const waits = [];
        let next = null;
        CHECKS.forEach(check => {
            const rule = RULES[check.id];
            const needs = check.id !== 'arrived' && !s.arrived ? true : rule.needs ? rule.needs(s) : '';
            const state = rule.shown && !rule.shown(s) ? 'hidden'
                : rule.done(s) ? 'done'
                : needs ? 'held'
                : rule.waits && rule.waits(s) ? 'waiting' : 'open';
            checks[check.id] = { state, needs: state === 'held' && typeof needs === 'string' ? needs : '' };
            if (state === 'waiting') waits.push(check);
            if (state === 'open' && !next) next = check;
        });
        const group = next ? 'todo'
            : !waits.length ? 'cleared'
            : !s.arrived ? 'coming'
            : waits.length === 1 && waits[0].id === 'approved' ? 'pend' : 'waiting';
        return { checks, next, waits, group, needsCorrection: needsCorrection(s) };
    }

    return { weight, sheet, read, CHECKS, REMEMBERS_LOAD };
})();
