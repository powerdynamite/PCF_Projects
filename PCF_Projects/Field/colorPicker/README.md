# Color Picker

> **Credits:** This control is a revamp of the [Color Picker](https://github.com/danielftk/PCF_Projects/tree/master/PCF_Projects/Field/colorPicker) by **[Daniel Montiel](https://github.com/danielftk)**. The original idea and first version are Daniel's. This version rebuilds it on Fluent UI v9 and makes it quicker to use and easier to set up. See [ORIGIN.md](ORIGIN.md).

Pick a color from a palette, from the full color picker, or by typing a hex code. The color is saved as `#RRGGBB` text, ready to use in views, business rules, Power Automate or canvas formulas (`ColorValue(ColorPicker1.colorValue)`).

![Preview](docs/preview.png)

## Works with
- [x] Model-driven apps
- [x] Canvas apps
- [ ] Power Pages (not tested)

## What's new compared with the original

| | Original (v0.0.1) | Revamp (v2.0.0) |
|---|---|---|
| Look | Fluent UI v7 button and side panel | Fluent UI v9 field with a color swatch; follows the app's theme |
| Picking a color | Open a side panel, pick, press "Seleccionar Color" | One click: palette popover, or **More colors…** for any color |
| Palette | None | Default palette based on Fluent colors, or your own list |
| Typing a hex code | No | ✅ `#0f6cbd`, `0F6CBD` and `#abc` are all accepted and saved as `#0F6CBD` |
| Restrict to set colors | No | ✅ *Allow any color = No* |
| Clear the color | No | ✅ |
| Language | Spanish only | English and Spanish, and easy to add more |
| Read-only form | Ignored (only field security) | ✅ |
| Empty field | Saved white (#FFFFFF) | Stays empty and shows `---` |
| Size | Fluent v7 bundled in | 22 KB; React and Fluent from the platform |

## Install
1. Download `ColorPicker_managed.zip` from the latest release.
2. In [make.powerapps.com](https://make.powerapps.com): **Solutions → Import solution**, then pick the zip.

## Set up

### Model-driven app
1. Add a **single line of text** column (7 characters is enough) for the color.
2. In the form designer, select the field: **Components → + Component → Color Picker**.
3. Optionally set **Palette** to your brand colors and **Allow any color** to *No*.
4. Save and publish.

### Canvas app
1. **Insert → Get more components → Code → Color Picker**.
2. Bind **Color field**, then use the result, for example `Rectangle1.Fill = ColorValue(ColorPicker1.colorValue)`.

## Properties

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| Color field | Single line of text | Yes | | Stores the color as `#RRGGBB` |
| Palette | Text | No | Fluent palette (21 colors) | Hex codes separated by commas, e.g. `#0F6CBD, #C50F1F, #107C10`. Invalid entries are skipped |
| Allow any color | Yes / No | No | Yes | *No* limits users to the palette: the hex box becomes read-only and **More colors…** is hidden |
| Appearance | Filled darker / Outline / Underline / Filled lighter | No | Filled darker | Input style. *Filled darker* matches modern model-driven forms |

### How it works
- Click the swatch (or, when only palette colors are allowed, anywhere in the box) to open the palette. The current color has a check mark.
- **More colors…** opens your browser's or device's own color picker.
- Type a hex code and press **Enter** or leave the box. **Esc** undoes your typing.
- **Clear** empties the field.

## Upgrading from the original
This is a **separate control** (namespace `PcfRevamp`). On each form, add **Color Picker** to the same text field and remove the old *colorPicker* control. Existing values such as `#FF0000` keep working; lower-case values are shown and saved in upper case.

## Add a language
Copy `ColorPicker/strings/ColorPicker.1033.resx` to `ColorPicker.<LCID>.resx` (for example `1036` for French), translate the values, and add a `<resx>` line for it in `ControlManifest.Input.xml`.

## Build
```bash
npm install
npm run build      # build the control
npm start          # test harness at http://localhost:8181
npm test           # unit tests
```
To package a solution:
```bash
pac solution init --publisher-name PcfRevamp --publisher-prefix pcfr --outputDirectory solution
cd solution
pac solution add-reference --path ..
dotnet build -c Release
```

## Changelog
- **2.0.0**: Fluent UI v9 revamp: palette popover, custom palettes, typed hex codes, clear, English and Spanish, read-only handling.
- 0.0.1: original control by Daniel Montiel.

## License
MIT. Original © 2020 Daniel Montiel. Revamp © 2026 PCF Revamp contributors. See [LICENSE](LICENSE).
