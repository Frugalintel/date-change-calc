# RDD Calculator

Works out the Required Delivery Date (RDD) for a DP3 domestic (Code D) household goods shipment and copies a ready-made message. It is plain HTML, CSS and JavaScript: no login, no framework, nothing to install.

**Use it here:** [https://frugalintel.github.io/date-change-calc/](https://frugalintel.github.io/date-change-calc/)

## How to use it

1. Enter the new pickup date, weight and distance. The pack date is optional.
2. For a shipment to or from Alaska, choose +5 or +16 days.
3. Pick a message type and press Copy.

The RDD updates as you type. You can type dates like `7/15/26` or `07152026`, paste them, or use the calendar.

| Keys | What they do |
| --- | --- |
| Enter | Calculate |
| Ctrl+Enter | Calculate and copy |
| Ctrl+C | Copy the message, when nothing is selected |
| Alt+1 to Alt+6 | Choose the message type |
| Up and Down in a date box | Move the date by one day |

## Themes

Open Settings and pick a theme. Its own options appear underneath, and each theme remembers its options when you switch.

| Theme | Its options |
| --- | --- |
| Wasteland | Screen color, housing paint, glow, scan lines |
| Neon 80s | Two neon colors, sky, grid speed, glow, flickering sign |
| Intake | Four rooms (hall, records, dock, corridor), time of day, haze, the figure at the window, failing lights |
| Art Box | Eight styles, each with four colors. Kids' art: cut paper, sidewalk chalk, paint project, art table. Studio art: watercolor, newspaper comic, blueprint, leaded glass |

In Intake, the Auto time of day follows your computer's clock: morning from 5, midday from 10, evening from 4 PM, night from 8 PM.

Text size, motion, the start-up screen and your own message wording are shared by every theme. Everything is saved in your browser only.

## How the RDD is worked out

- Transit days come from the DP3 Transit Time Tables, effective 15 May 2026.
- Alaska adds 5 or 16 port days.
- An RDD that lands on a weekend or federal holiday moves to the next business day.
- Peak season is May 15 to September 30. The page shows which season the new pickup date is in.
- The pickup spread runs from 5 days before the pickup date to 1 day after.

## Links from a spreadsheet

A link can fill in the page:

```
https://frugalintel.github.io/date-change-calc/?packDate=2026-07-13&loadDate=2026-07-15&weight=5000&distance=900
```

You can also add `&alaska=standard` (+5 days) or `&alaska=remote` (+16 days), and `&format=` with `simple`, `osnp`, `osp`, `isp`, `isnp` or `dpsr`.

In Google Sheets or Excel, with the pickup date in A2, weight in B2 and distance in C2:

```
=HYPERLINK("https://frugalintel.github.io/date-change-calc/?loadDate="&TEXT(A2,"yyyy-mm-dd")&"&weight="&B2&"&distance="&C2, "RDD")
```

## Changing things

| To change | Edit |
| --- | --- |
| Transit days, weight bands, Alaska days, peak season | `data/transit.js` |
| Message wording | `data/messages.js` |
| One-time closures (federal holidays are automatic) | `data/holidays.js` |
| Wasteland colors, sizes, spacing | the block at the top of `css/styles.css` |
| Neon 80s colors and sizes | the block at the top of `css/theme-neon.css` |
| Intake colors and what each time of day does to them | the blocks at the top of `css/theme-intake.css` |
| Intake pictures | `images/intake`, one per room and time of day, such as `hall-evening.webp` |
| Art Box styles and their colors | `ART_STYLES` in `js/themes.js`. How to add a style is at the top of `css/theme-artbox.css` |
| Art Box pictures | `images/art`, one folder per style and color, such as `paper/day`. `small.webp` in each is the picture on its button in Settings |
| Theme names, their options and one-click colors | `js/themes.js` |

After changing a file, raise its `?v=` number in `index.html` so browsers load the new copy.

For Art Box, raise the whole version instead: replace the old number with the new one in `index.html`, at the top of `js/themes.js` (`VERSION`) and in every file in `css/art`. The three have to match, because a style's script knows where each letter is in its pictures.

The rules are in `js/calc.js`. The other files in `js` run the page, the calendar and Settings.

To try changes on your own computer, download the project and double-click `index.html`.

## License

MIT License. The Neon 80s fonts are under the SIL Open Font License; each license is next to its font in `Fonts/Neon`. The Intake and Art Box fonts use the same license, in `Fonts/Intake` and `Fonts/ArtBox`.
