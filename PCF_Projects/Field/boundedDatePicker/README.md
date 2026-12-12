# Bounded Date Picker

> **Credits:** This control is a revamp of [boundedDatePicker](https://github.com/danielftk/PCF_Projects/tree/master/PCF_Projects/Field/boundedDatePicker) by **[Daniel Montiel](https://github.com/danielftk)**. The idea of a date picker with an earliest and latest date, including limits counted from today, is Daniel's. This version rebuilds it on Fluent UI v9 and adds the features below.

A date picker for Date Only columns with an earliest and a latest date, such as "today to 30 days from now". Days outside the limits are crossed out, and the control says why they can't be picked.

## Works with
- [x] Model-driven apps
- [ ] Canvas apps (not tested)

## What's new compared with the original

| | Original (v0.0.1) | Revamp (v1.0.1) |
|---|---|---|
| UI library | Fluent UI v7 (office-ui-fabric-react), bundled | Fluent UI v9 from the platform, follows the app's theme |
| Limits | A date, or a number of days from today, behind a Yes/No switch each | Also two plain settings, *Earliest date (days from today)* and *Latest date (days from today)*: `0` and `30` mean "today to 30 days from now" |
| Days you can't pick | Greyed out, no reason | Crossed out (not only a colour); the hint under the field says the range; hovering or clicking a day says "Too early: the earliest date you can pick is 12/12/2026." |
| Typing | Not allowed | Type a date in your own format (`24/12/2026`, `24.12`, `2026-12-24`, `24 December`); a date out of range or unreadable gets a message and is not saved |
| Date format and week start | Month and day names from the user, week always starts on Monday | The user's date format and first day of the week |
| Week numbers | Fluent's week numbers | ISO 8601 week numbers |
| Keyboard | Fluent's | Arrows, Page Up/Down (month), Shift+Page Up/Down (year), Home/End, Enter, Escape; Alt+Down opens the calendar |
| Saved date out of range | Not shown | A warning: "The saved date is outside the dates you can pick now." |
| Wrong settings | Nothing could be picked, no message | "No date can be picked: the earliest date (...) is after the latest date (...)." |
| New placements | Limited to 1 Jan 2020 – 30 Dec 2020 by default | No limits until you set them |
| Read-only and field security | Disabled only | Read-only, and `***` when the user can't read the column |

## Upgrading from 0.0.1
The namespace (`ftk.PCFControls`), the control name and every property keep their names and types, so importing this version upgrades forms that already use the control, and their limits keep working. The two new settings are optional. When both an old and a new limit are set, the stricter one is used.

## Set up (model-driven form)
1. Select a **Date Only** column on the form.
2. **Components → + Component → Bounded Date Picker**.
3. Fill in:

| Property | Example | Description |
|---|---|---|
| Show week numbers | Yes | ISO week numbers in the calendar |
| Earliest date (days from today) | `0` | `0` = today, `-7` = a week ago. Empty = no earliest date |
| Latest date (days from today) | `30` | `30` = 30 days from today. Empty = no latest date |
| Use "Earliest/Latest date (fixed or column)" | No | Kept from 0.0.1: Yes to use the setting below |
| Earliest/Latest date (fixed or column) | another date column | A date, another date column, or a whole number of days from today |

4. Save and publish.

## Build
```
npm install
npm run build
npm test
```

## Licence
MIT, as the rest of this repository. Original control © 2020 Daniel Montiel.
