# Colorized Grid

> **Credits:** This control starts from the [colorizedGrid](https://github.com/danielftk/PCF_Projects/tree/master/PCF_Projects/Dataset/colorizedGrid) project by **[Daniel Montiel](https://github.com/danielftk)**. The original was an empty starter (version 0.0.1) with the idea and the name; this version builds the control on Fluent UI v9.

A subgrid or view that colours a column's values, or whole rows, from simple rules: overdue dates in red, big deals in green, inactive rows in grey. A legend says what each colour means.

## Works with
- [x] Model-driven apps (subgrids and views)
- [ ] Canvas apps (not tested)

## Features
- **Rules in the settings**, no code: `<today=red:Overdue; <=today+7=yellow:Due soon; *=green:On time`.
- **Not colour alone**: the value is always shown as text, the legend gives each colour a name, and the rule's label is read out by screen readers and shown on hover.
- **Theme colours**: named colours come from the Fluent palette, so they work in light and dark themes. `#rrggbb` also works, with black or white text, whichever reads better.
- **Click a row to open it** (or press Enter). Select rows with the checkboxes for the command bar.
- **Sort** by clicking a column header.
- Paging with Load more, and a row count.
- A message names any rule it can't read, or a column to colour that isn't in the view.

## Moving from 0.0.1
0.0.1 had no code, so nothing used it. This version is a new control, `PcfRevamp.ColorizedGrid`.

## Set up (model-driven)
1. Add a subgrid to a form (or open a view), then **Components → + Component → Colorized Grid**.
2. Fill in:

| Property | Example | Description |
|---|---|---|
| Column to colour (`colorColumn`) | `scheduledend` | Logical name of a column in the view. Empty: the first column |
| Colour rules (`colorRules`) | `<today=red:Overdue; *=green` | See below |
| Colour (`colorTarget`) | Cell | Cell: the value only. Row: also tint the row |
| Show legend (`showLegend`) | Yes | What each colour means, above the grid |

3. Save and publish.

### Rules
`condition=colour` or `condition=colour:Label`, separated by `;`. The first rule that matches wins.

| Condition | Matches |
|---|---|
| `Active` | The text, ignoring case and accents |
| `~urgent` | Text that contains "urgent" |
| `>1000`, `>=0`, `<5`, `<=5`, `=3` | Numbers |
| `10..50` | Numbers from 10 to 50 |
| `<today`, `today`, `<=today+7`, `>=today-30` | Dates, compared with today |
| `(empty)` | No value |
| `*` | Anything (put it last) |

Colours: `red`, `green`, `yellow`, `orange`, `blue`, `purple`, `teal`, `pink`, `grey`, or `#rrggbb`.

## Build
```
npm install
npm run build
npm test
```

## Licence
MIT, as the rest of this repository. Original project © 2020 Daniel Montiel.
