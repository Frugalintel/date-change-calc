# RDD Calculator

Works out the Required Delivery Date (RDD) for a DP3 domestic (Code D) household goods shipment and copies a ready-made message. It is plain HTML, CSS and JavaScript: no login, no framework, nothing to install.

**Use it here:** [https://frugalintel.github.io/date-change-calc/](https://frugalintel.github.io/date-change-calc/)

## How to use it

1. Enter the new pickup date, weight and distance. The pack date is optional.
2. For a shipment to or from Alaska, choose +5 or +16 days.
3. Pick a message type and press Copy.
4. Once the member has agreed, press Copy agent reply in the message box. It copies the dates as an answer to the agent, whichever message type is chosen. The message box then shows what was copied.

The RDD updates as you type. You can type dates like `7/15/26` or `07152026`, paste them, or use the calendar.

Under the date, the move stands in steps: pack, pickup and RDD, with the time between them, such as `18 days + 1 day (Sunday)`. The last part is only there if the RDD moved, and says how far and past which weekend or holiday. When a date first appears, and each time you press Calculate, a truck drives from the pickup to the RDD. With motion off it is already there.

| Keys | What they do |
| --- | --- |
| Enter | Calculate |
| Ctrl+Enter | Calculate and copy |
| Ctrl+C | Copy the message, when nothing is selected |
| Alt+1 to Alt+6 | Choose the message type |
| Up and Down in a date box | Move the date by one day |

## Check a whole file of RDDs

Press Check RDDs at the top, or drop a file anywhere on the page. It takes `.xlsx`, `.xlsm` and `.csv` files, up to 5,000 rows at a time, and rows pasted from Excel with their column names.

| Column | |
| --- | --- |
| Pickup (load) date, weight, miles, RDD | Needed |
| Shipment number or GBL, pack date, Alaska, service code | Used if the file has them |
| Everything else | Not used, but kept in the download |

The columns are found by their names and what is in them. When that isn't certain, the page asks before it shows any results. The columns it used stay above the results and can be changed there. Without an Alaska column, choose +5 or +16 days for the whole file.

| Result | What it means |
| --- | --- |
| Needs correction | The RDD in the file is earlier than the calculator's |
| Can't check | Something is missing or can't be read, or the shipment isn't Code D. The note says what |
| Extended | The RDD in the file is later than the calculator's. A note says when it falls on a weekend or holiday |
| Matches | Both are the same |

- Press a total to see only those rows.
- Open puts that shipment in the calculator. Back to results returns to the list.
- Copy the ones to fix gives a plain list with the pickup date, the RDD in the file and the right one.
- Download results gives a `.csv` with every column of the file, the calculator's RDD, the result, the days off and a note.

The file is read on your computer. Nothing from it is sent, saved or put in a link, and it is gone when you clear the results or close the page. An older `.xls` file has to be saved as `.xlsx` or `.csv` first.

## Themes

Open Settings and pick a theme. Its own options appear underneath, and each theme remembers its options when you switch.

| Theme | Its options |
| --- | --- |
| Video games, Wasteland | The green screen the page starts with. Screen color, housing paint, glow, scan lines |
| Video games, Dark fantasy | Two painted places: a campfire in a winter forest, or the bridge to a gate. Fire (orange, blue, green, violet), banner (red, black, gold, gray), weather (snow, ash, rain, clear), cloak (gray, red, black, fur). While Alaska is on, both have a weather of their own |
| Video games, Movie poster | A closed theater at night. The ticket window has the entries, the poster in its case the date, the notice on the door the message. Movie (city, farmhouse, carnival). The case is dark until there is an answer, and the dates on the notice are scratched out until then. While Alaska is on, there is snow and another light |
| Neon 80s | Two neon colors, sky, grid speed, glow, flickering sign |
| Intake | Four rooms (hall, records, dock, corridor), time of day, haze, the figure at the window, failing lights |
| Art Box | Eight styles, each with four colors. Kids' art: cut paper, sidewalk chalk, paint project, art table. Studio art: watercolor, newspaper comic, blueprint, leaded glass |
| Semi truck | Six sceneries (Pacific Coast, Rocky Mountains, Great Plains, New England, Florida Keys, desert at night), what hangs from the roof (dice, dog tags, pine cone), what stands on the dash (hula girl, dog, cactus), cabin lights |
| Boring, beige machine | An old printing calculator on a desk. Plastic (putty, avocado, brown, gray), age (new, used, old), desk (wood, linoleum, steel), light (afternoon, office, evening), sticker (asset tag, inspection tag, name tape, none) |
| Boring, cardboard box | A moving box on the floor of an emptied room. Floor (wood, carpet, tile, linoleum), box (used, new, beat up), tape (brown, clear, fragile), marker (none, Kitchen, Garage, Misc.), light (afternoon, overcast, evening), sticker (orange, yellow, green, pink) |
| Boring, break room fridge | An old fridge with a white board, papers and magnets on its door. Fridge (white, almond, avocado, black), magnets for the message types (bottle caps, office, fruit), marker (red, green, purple), paper (party, potluck, cleaning, none), note (yellow, pink, blue, none), light (morning, office, evening). What is pressed on the white board rubs off a little each time. Loading the page again makes it new |
| Boring, coffee maker | A coffee maker with a screen on an office counter. Machine (silver, black, cream, brown), screen (green, amber, red, blue), pods for the message types (brown, foil, mixed), cup (glass mug, white mug, paper cup, travel mug), counter (laminate, stone, wood), light (morning, office, night). The cup is empty until there is a date and fills when you press Calculate |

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

## The mini window

The little device beside Check RDDs opens a small calculator in a window of its own, which stays on top of other programs (Chrome and Edge on a computer; elsewhere it is an ordinary small window). The tab it came from has to stay open. It uses the same rules and messages as the site, with the visitor's own wording if they changed it in Settings. What is filled in on the page goes along; if nothing there is new, the mini window keeps its own entries. On phones the key isn't shown.

- `js/mini-key.js` is the key. Its place in each theme is in `css/styles.css`, under "THE MINI WINDOW". Its pictures are `images/mini/icon-*.webp`, one per screen color.
- `js/mini.js` does the work: entries, answer, copying, layouts, colors and the window.
- While a date box is being filled in, a calendar lies under it. Typing works as before and the calendar follows. Without a year (`7/15`), the year is filled in on Tab or Enter: the one nearest to the other date, or else the one that is most likely still to come. The main page still asks for the year.
- `js/mini-screen.js` draws the glass screen with the graphics card. The numbers that set its look are at the top, under `SET`. Without a graphics card the page shows a still picture of the device instead.
- `js/mini-light/` holds the light on the device for each layout, `images/mini/` the still pictures.

Where the computer has a graphics card, the device is a solid object made with Three.js, which is only fetched when the pointer comes to the key. Housing, glass, keys and knob are real shapes with physical materials. Without one it is the flat glass screen. `mini-3d.html` and `mini.html` show the two on a page of their own; `mini-3d.html` is also what opens in browsers without a window that stays on top.

- `js/mini-3d.src.js` is the code to read and change. `js/mini-3d.js` is made from it, together with Three.js: in a folder with both installed (`npm i three esbuild`), run `npx esbuild mini-3d.src.js --bundle --minify --format=iife --outfile=mini-3d.js`.
- `js/mini-3d/` holds the shapes, the materials and the soft light for each layout, made in Blender.

## Changing things

| To change | Edit |
| --- | --- |
| Transit days, weight bands, Alaska days, peak season | `data/transit.js` |
| Message wording, also of the reply to the agent | `data/messages.js` |
| One-time closures (federal holidays are automatic) | `data/holidays.js` |
| Wasteland colors, sizes, spacing | the block at the top of `css/styles.css` |
| Neon 80s colors and sizes | the block at the top of `css/theme-neon.css` |
| Intake colors and what each time of day does to them | the blocks at the top of `css/theme-intake.css` |
| Intake pictures | `images/intake`, one per room and time of day, such as `hall-evening.webp`. `trip.webp` has the box, the truck and the house of the steps |
| Art Box styles and their colors | `ART_STYLES` in `js/themes.js`. How to add a style is at the top of `css/theme-artbox.css` |
| Art Box pictures | `images/art`, one folder per style and color, such as `paper/day`. `small.webp` in each is the picture on its button in Settings |
| Semi truck pictures | `images/truck`: `scene` has the view for each scenery, `cab` the inside of the truck in each light, `phone` the same in pieces for phones, `steps` the drawings of the steps, `panel` the frames of Settings, the calendar and Check RDDs by day and by night, `small` the pictures on the buttons in Settings. Files ending in `-1` are for ordinary screens, the others for large and dense ones. `TRUCK` in `js/themes.js` says which light goes with which scenery |
| Semi truck colors and layout | `css/theme-truck.css`. Its parts are listed at the top. `js/truck.js` puts the painted pieces behind the page and lays the words on the sign |
| Beige machine pictures | `images/boring/machine`: `scene` has the desk, the machine, the pad and the slip in each light, `down` and `copydown` the pressed keys, `phone` the pieces for phones, `panel` the frames of Settings, the calendar and Check RDDs, `small` the pictures on the buttons in Settings. Files ending in `-1` are for ordinary screens, the others for large and dense ones |
| Beige machine colors and layout | `css/boring/machine.css`. Its parts are listed at the top. `js/boring/machine.js` puts the pictures behind the page, draws the ruler and feeds the slip out |
| Cardboard box pictures | `images/boring/box`: `scene` has the wall, the floors and the box in each light, the torn pieces that stand out of the box (`up`), the tapes, the stickers, the room names, the label and the slip. `phone`, `panel`, `small` and the `-1` files are as in the beige machine |
| Cardboard box colors and layout | `css/boring/box.css`. Its parts are listed at the top. `js/boring/box.js` puts the pictures behind the page, draws the line of the trip and puts the label and the slip on |
| Break room fridge pictures | `images/boring/fridge`: `scene` has the fridge and the kitchen in each light, the two sheets, the magnets, the pens, the papers and the notes. `board` has what is written on the white board, and what it leaves behind when it is rubbed off. `phone`, `panel`, `small` and the `-1` files are as in the beige machine |
| Break room fridge colors and layout | `css/boring/fridge.css`. Its parts are listed at the top. `js/boring/fridge.js` puts the pictures behind the page, draws the line of the trip, brings the two sheets and rubs the marker off. `MOST` in it is the number of presses until the board is as worn as it gets |
| Coffee maker pictures | `images/boring/coffee`: `scene` has the wall, the machine and the counter in each light, the screen, the panel of the date switched on, the keys held down, the cups and what is poured into them, the rack with its pods, the card and the red label. `phone`, `panel`, `small` and the `-1` files are as in the beige machine |
| Coffee maker colors and layout | `css/boring/coffee.css`. Its parts are listed at the top. `js/boring/coffee.js` puts the pictures behind the page, draws the segments of the screen that are off and the line of the trip, lights the panel and fills the cup |
| Boring options and what is written on the stickers | `BORING_STYLES` in `js/themes.js`, and `STICKERS` at the top of `js/boring/machine.js` |
| Another style for Boring | Its files are one stylesheet, one script and one folder of pictures. TO ADD ONE above `BORING_STYLES` in `js/themes.js` has the steps. Settings shows it as one more choice by itself, with the picture `small/style-<id>.webp` from its folder |
| Dark fantasy pictures | `images/games/fantasy`: `campfire` and `gate` have one folder each. `wide` has the scene in each weather with what lies over it (knight, banners, light, fire, what falls), `up` or `phone` the scene for phones, `ui` the pieces of the page such as entries and keys. `panel` has the boards, keys and the paper of Settings, the calendar and Check RDDs, `small` the pictures on the buttons in Settings, those of the gate begin with `gate-`. Files ending in `-1` are for ordinary screens, the others for large and dense ones |
| Dark fantasy colors and layout | `css/games/fantasy.css` has what both places share, `campfire.css` and `gate.css` in `css/games/fantasy` the picture, layout and fonts of each. Only the one for the chosen place is loaded, after the shared one. `js/games/fantasy.js` puts the pictures behind the page, lays the date on the banner of the gate, and lights the fire or opens the gate once for an answer |
| Dark fantasy options, and another style for Video games | `GAMES_STYLES` in `js/themes.js`. Another style is one entry there, one stylesheet in `css/games`, one script in `js/games` and one folder of pictures in `images/games`. TO ADD ONE above the list has the steps, and Settings shows the style as one more choice in the row Style by itself. The picture on the card is `images/games/card.webp` |
| Movie poster pictures | `images/games/poster`. `wide` has the theater, the poster and the notice, each dark and lit (`-dark`, `-lit`), and what goes on beside, above and below them. Names with `-ak` are for Alaska. Files ending in `-1` are half as large, for ordinary screens. `ui` has the small pieces of the page, `trip` the cup and the ball of paper, `panel` the boards and keys of Settings, the calendar and Check RDDs, `up` what windows under 960 wide use in their place (`street` is the upright poster with the wall and the curb), `small` the pictures on the buttons in Settings |
| Movie poster colors and layout | `css/games/poster.css`, and `css/games/poster-phone.css` for windows under 960 wide. `js/games/poster.js` puts the pictures behind the page, fits the date and lights the case once for an answer. Where things stand is written in units of a scene of 1440 by 810 |
| Another movie for the movie poster | Two steps. 1. One more line in the option `movie` of the entry `poster` in `GAMES_STYLES` (`js/themes.js`), such as `['desert', 'Desert']`. 2. Its pictures in `images/games/poster/wide`: `poster-dark-desert`, `poster-lit-desert`, `theater-lit-desert` and `down-lit-desert`, the same four with `ak` (`poster-ak-dark-desert`, `poster-ak-lit-desert`, `theater-ak-lit-desert`, `down-ak-lit-desert`), each also half as large with `-1` at the end, for phones the upright poster in `up` (`street-dark-desert`, `street-lit-desert`, `street-ak-dark-desert`, `street-ak-lit-desert`), and `small/movie-desert.webp` (216 by 216) for Settings. Sizes: poster 1504 by 1116, theater 2880 by 1620, down 2880 by 528, street 860 by 1560. The lower part of the poster stays dark and calm, the date stands there, and so does the middle of its upper edge behind the title. Nothing else has to change |
| How the steps (pack, pickup, RDD) are laid out and how the truck drives | the part headed THE TRIP in `css/styles.css` |
| Drawings of the steps | Wasteland and Neon 80s: the ones whose names start with `t-` and `n-` at the top of `index.html`. Intake, Art Box and Semi truck: with their other pictures. Boring: the truck is in `machine.css`, `box.css`, `fridge.css` and `coffee.css` in `css/boring`. Dark fantasy and Movie poster: with their other pictures |
| How a file is read and checked | `js/check.js` |
| The Check RDDs panel | `js/check-panel.js` and `css/check.css`. `js/check-key.js` loads them, so the page itself starts without them |
| How the panel looks in one theme | the block headed CHECK RDDS at the end of that theme's stylesheet. The names it can set are at the top of `css/check.css` |
| Theme names, their options and one-click colors | `js/themes.js` |

After changing a file, raise its `?v=` number in `index.html` so browsers load the new copy.

For Art Box, Semi truck, Boring, Dark fantasy and Movie poster, and for `js/check.js`, `js/check-panel.js`, `css/check.css` and everything of the mini window, raise the whole version instead: replace the old number with the new one in `index.html`, `mini.html` and `mini-3d.html`, at the top of `js/themes.js` (`VERSION`) and in every file in `css/art`. They have to match, because a style's script knows where each letter is in its pictures.

The rules are in `js/calc.js`. The other files in `js` run the page, the calendar and Settings.

To try changes on your own computer, download the project and double-click `index.html`.

## License

MIT License. The Neon 80s fonts are under the SIL Open Font License; each license is next to its font in `Fonts/Neon`. The Intake, Art Box, Semi truck and Boring fonts use the same license, in `Fonts/Intake`, `Fonts/ArtBox`, `Fonts/Truck` and `Fonts/Boring`. Dark fantasy uses EB Garamond, Alegreya Sans, Vollkorn and Source Sans 3 under it too, in `Fonts/Games`. Movie poster uses League Gothic, Oswald and IBM Plex Sans Condensed under it, in the same folder. The cardboard box uses Archivo, cut down to the letters, weights and widths it needs, and IBM Plex Mono. The break room fridge uses Sofia Sans, Sofia Sans Extra Condensed and, for the writing on the board, Board Hand, a font by Kimberly Geswein with the letters it needs. The coffee maker uses Sofia Sans in four widths, Public Sans for the message and, for the numbers on the screen, Readout Seven: the ten digits of DSEG7 Classic by keshikan, with a plain 7. Semi truck also uses two of the Art Box fonts, and the beige machine one of the Intake fonts.
