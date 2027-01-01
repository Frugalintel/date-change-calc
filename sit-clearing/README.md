# SIT Clearing

A sheet for each shipment that is being cleared for SIT. Tick what is done, and the sheet says what to do next. It is plain HTML, CSS and JavaScript: no login, no framework, nothing to install.

## How to use it

1. In the morning, add every precleared shipment: type the GBL or name and press Enter, or paste a whole list with one shipment per line.
2. When a shipment arrives, open its sheet and tick that it has arrived.
3. Do what the yellow box says and tick it. The box moves on to the next thing.

Precleared means that within 24 hours of arrival customer service reached the member, the member confirmed SIT is needed, and it is in DPS Remarks. Only add a shipment once that is done.

The list shows where every shipment stands:

| Group | What it means |
| --- | --- |
| To do | There is something you can do now. It is under the name |
| Waiting | Someone else has to act: the weight, a weight correction or the heavy weight |
| Not arrived | The sheet is set up and the shipment is on its way |
| SIT PEND | Submitted, and waiting on approval in DPS |
| Cleared | SIT is approved. Remove all takes these off the list |

## What the sheet checks

| Step | What has to happen first |
| --- | --- |
| Arrival | |
| Weight | The shipment has arrived. Whole: the weight of the whole. Split: the weight entered includes all portions, or is flagged and corrected, and then the net weight of the portion going to storage |
| Destination agent: correct, and SIT approved | The shipment has arrived |
| Tell customer service the whole or split has arrived | Whole or split is chosen |
| Reweigh: hauler and DA advised, heavy weight asked for, heavy weight in | The shipment has arrived |
| Authorize the DA to offload | The DA is checked, and the heavy weight is in or no reweigh is needed |
| Arrive in DPS as a whole or split | The weight step is done and the offload is authorized |
| Submit for SIT in DPS | Arrived in DPS |
| Update the task to SIT PEND | Submitted for SIT |
| SIT approved in DPS | The task says SIT PEND |

- While the sheet waits on someone, it moves on to whatever else can be done. A weight correction holds back only the arrival in DPS.
- If whole changes to split or the other way around, customer service and the arrival in DPS have to be done again, because they were told the other one.
- When the rest of a split arrives, add it as its own shipment, such as `KKFA0012345 portion 2`.

## Where the sheets are kept

In your browser, on your computer. Nothing is sent anywhere. That also means a coworker or another computer does not see your sheets, and clearing the browser's data removes them.

## Changing things

| To change | Edit |
| --- | --- |
| The words on the sheet and the names of the groups | `data/steps.js` |
| What has to happen before what | `js/rules.js` |
| Colors and sizes | the block at the top of `css/styles.css` |
| The page itself: the list, saving, the open sheet | `js/app.js` |

After changing a file, raise its `?v=` number in `index.html` so browsers load the new copy.

To try changes on your own computer, download the project and double-click `index.html`.
