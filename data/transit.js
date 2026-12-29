/* TRANSIT TIMES
   Source: DP3 Transit Time Tables, "Appendix L-Domestic" sheet, effective 15 May 2026.
   To update: change the numbers below and the date in sameSince, then raise the number after data/transit.js?v= in index.html.
   Each row is one mileage band. The five numbers are transit days for the five weight bands. */
const TRANSIT = {
    source: 'DP3 Transit Time Tables, effective 15 May 2026',

    /* The last day a number below changed: 9 Mar 2022 for the table, 12 Apr 2022 for Alaska, by the guide's
       own list of changes. Every guide since has the same numbers. "Check RDDs" warns about pickups before this.
       When you change a number, move this to the new guide's effective date. */
    sameSince: '2022-04-12',

    // Lowest weight (lbs) in each weight band
    weightBands: [1, 1000, 2000, 4000, 8000],

    rows: [
        // up to miles     1+  1000+ 2000+ 4000+ 8000+ lbs
        { miles: 250,  days: [16, 15, 14, 12, 11] },
        { miles: 500,  days: [19, 18, 15, 14, 12] },
        { miles: 750,  days: [22, 20, 18, 17, 15] },
        { miles: 1000, days: [24, 22, 19, 18, 16] },
        { miles: 1250, days: [24, 21, 19, 18, 17] },
        { miles: 1500, days: [25, 22, 20, 19, 18] },
        { miles: 1750, days: [26, 23, 21, 20, 19] },
        { miles: 2000, days: [27, 25, 22, 21, 20] },
        { miles: 2250, days: [28, 26, 24, 22, 21] },
        { miles: 2500, days: [29, 27, 25, 23, 22] },
        { miles: 2750, days: [30, 28, 26, 24, 23] },
        { miles: 3000, days: [31, 29, 27, 25, 24] },
        { miles: 7000, days: [44, 39, 41, 40, 43] }
    ],

    // Extra port days for shipments to or from Alaska (Note 2 on the same sheet)
    alaska: {
        standard: 5,   // Anchorage, Fairbanks and all other areas
        remote: 16     // Adak, Kodiak, Juneau, Ketchikan, Sitka and nearby
    },

    // Peak season, every year (month-day). Source: 400NG tariff
    peak: { start: '05-15', end: '09-30' }
};
