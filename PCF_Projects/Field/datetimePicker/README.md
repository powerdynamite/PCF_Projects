# Date Time Picker

> **Credits:** This control is a revamp of [datetimePicker](https://github.com/danielftk/PCF_Projects/tree/master/PCF_Projects/Field/datetimePicker) by **[Daniel Montiel](https://github.com/danielftk)**. This version rebuilds it on Fluent UI v9 and adds the features below.

Pick a date from a calendar and a time from a list, for Date and Time columns. It uses the user's own date and time format and their Dataverse time zone.

## Works with
- [x] Model-driven apps
- [ ] Canvas apps (not tested)

## What's new compared with the original

| | Original (v0.0.3) | Revamp (v1.0.1) |
|---|---|---|
| UI library | Material UI v4 and React 17, bundled | Fluent UI v9 and React from the platform, follows the app's theme |
| Time zone | Showed the time in UTC, so in UTC+5 a 9:00 meeting showed as 04:00 | The user's Dataverse time zone, as the standard control; a note when it differs from the computer's: "Times are in your Dataverse time zone (UTC+00:00), not this computer's (UTC+05:00)." Time Zone Independent columns are shown as stored |
| Date and time format | The browser's `datetime-local` box | The user's date and time format from Dataverse (for example `24/12/2026` and `14:30`, or `12/24/2026` and `2:30 PM`) |
| Time | Typed only | A list with a step of 15 minutes, 30 minutes or 1 hour; any time can still be typed (`9`, `930`, `9:30 pm`, `21:30`) |
| Calendar | The browser's | Calendar with the user's first day of the week, optional week numbers, keyboard support |
| Updates from the form | Kept the value from when the form opened | Follows changes made by other columns, business rules or scripts |
| Clearing | Not possible | Clear button |
| Errors | A red line about ISO formats | "Couldn't read "25:00" as a time. Type it like 9:30 AM." The value is not saved |
| Read-only and field security | Ignored | Read-only, and `***` when the user can't read the column |

## Upgrading from 0.0.3
The namespace (`ftk.customControls`), the control name and the `datetimeValue` property keep their names and types, so importing this version upgrades forms that already use the control. The new settings are optional.

## Set up (model-driven form)
1. Select a **Date and Time** column on the form.
2. **Components → + Component → Date Time Picker**.
3. Fill in:

| Property | Default | Description |
|---|---|---|
| Time list step | 30 minutes | 15 minutes, 30 minutes or 1 hour |
| Show week numbers | No | ISO week numbers in the calendar |

4. Save and publish.

Picking a date keeps the time; picking a time with no date uses today. A new date with no time starts at midnight, as the standard control.

## Build
```
npm install
npm run build
npm test
```

## Licence
MIT, as the rest of this repository. Original control © 2020 Daniel Montiel.
