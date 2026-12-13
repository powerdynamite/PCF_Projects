# Tag Picker

> **Credits:** This control is a revamp of the [tagPicker](https://github.com/danielftk/PCF_Projects/tree/master/PCF_Projects/Field/tagPicker) sample by **[Daniel Montiel](https://github.com/danielftk)**. The idea of a tag picker on a model-driven form is Daniel's. The original was a demo of the Fluent UI v7 TagPicker; this version rebuilds it on Fluent UI v9 and makes it a working control that saves the tags to the column.

Type tags into a text column and see them as chips. Press Enter, or type a comma or semicolon, to add a tag; paste a list such as `red, green; blue` to add several at once. The tags are saved as plain text (`red; green; blue`), so they work in views, search, Power Automate and Excel.

## Works with
- [x] Model-driven apps
- [ ] Canvas apps (should work; not tested)

## What's new compared with the original

| | Original (v0.0.1) | Revamp (v1.0.0) |
|---|---|---|
| Saving | Didn't read or save the column: tags were lost on save | Saved to the column as text, and read back when the form opens |
| Tags | A fixed list of colour names | Any tag, or only tags from your own *Suggested tags* list |
| Adding | Pick from the colour list only | Enter, comma or semicolon; pasting a list adds every tag |
| Duplicates | Possible | Ignored (ignoring case), with a note saying which were already there |
| Limits | Fixed at 2 tags | Your own maximum (or none); the column's length is respected, with a note for tags that didn't fit |
| Pop-ups | `alert()` on every pick; a "Disable tag picker" toggle on the form | None |
| Look | Fluent UI v7 | Fluent UI v9, the same as modern Power Apps; follows the app's theme |
| Size | Bundled React 17 and Fluent v7 | Uses the platform's React and Fluent |
| Read-only / field security | Not handled | Read-only chips; masked (****) when the user can't read the column |
| Keyboard | | Backspace in the empty box removes the last tag |

## Moving from 0.0.1
The sample never saved its column, so there is no data to move. This version is a new control, **PcfRevamp.TagPicker** (the same namespace as the Color Picker revamp in this repository). On forms that use the sample, replace it with this control; the bound property is still called `textField` (single line of text).

## Set up (model-driven form)
1. Add a **single line of text** column to the form (tags and separators count towards its maximum length).
2. Select it, then **Components → + Component → Tag Picker**.
3. Optional settings:

| Property | Default | Description |
|---|---|---|
| Suggested tags | | Tags offered as you type, separated by commas or semicolons |
| Allow new tags | Yes | *No*: only suggested tags can be picked |
| Maximum number of tags | No limit | |
| Saved with | Semicolons | `a; b` or `a, b`. Both are read either way |
| Placeholder | "Type a tag and press Enter" | |

4. Save and publish.

## Build
```
npm install
npm run build
npm test
```

## Licence
MIT, as the rest of this repository. Original sample © 2020 Daniel Montiel.
