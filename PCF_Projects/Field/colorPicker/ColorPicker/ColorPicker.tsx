import * as React from "react";
import {
    Button,
    Field,
    FluentProvider,
    Input,
    InputProps,
    makeStyles,
    mergeClasses,
    Popover,
    PopoverSurface,
    PopoverTrigger,
    shorthands,
    Theme,
    tokens,
} from "@fluentui/react-components";
import { normalizeHex, readableOn } from "./color";

export type Appearance = NonNullable<InputProps["appearance"]>;

export interface ColorPickerProps {
    value: string | null;
    palette: string[];
    allowCustom: boolean;
    appearance: Appearance;
    disabled: boolean;
    masked: boolean;
    theme: Theme;
    getString: (key: string) => string;
    onChange: (value: string | null) => void;
}

const useStyles = makeStyles({
    root: { width: "100%", backgroundColor: "transparent" },
    input: { width: "100%" },
    swatchButton: {
        minWidth: "24px",
        width: "24px",
        height: "24px",
        ...shorthands.padding(0),
        ...shorthands.borderRadius(tokens.borderRadiusMedium),
        ...shorthands.border("1px", "solid", tokens.colorNeutralStroke1),
    },
    empty: {
        // Diagonal line = "no colour"
        backgroundImage: `linear-gradient(to top right, transparent calc(50% - 1px), ${tokens.colorPaletteRedBorder2} 50%, transparent calc(50% + 1px))`,
        backgroundColor: tokens.colorNeutralBackground1,
    },
    surface: { width: "248px", ...shorthands.padding(tokens.spacingVerticalM, tokens.spacingHorizontalM) },
    grid: { display: "grid", gridTemplateColumns: "repeat(7, 28px)", ...shorthands.gap("6px") },
    swatch: {
        width: "28px",
        height: "28px",
        minWidth: "28px",
        ...shorthands.padding(0),
        ...shorthands.borderRadius(tokens.borderRadiusMedium),
        ...shorthands.border("1px", "solid", tokens.colorNeutralStroke1),
        fontSize: "14px",
        fontWeight: tokens.fontWeightBold,
        ":hover": { transform: "scale(1.1)" },
    },
    selected: { ...shorthands.outline("2px", "solid", tokens.colorNeutralForeground1), outlineOffset: "1px" },
    actions: { display: "flex", justifyContent: "space-between", marginTop: tokens.spacingVerticalM, ...shorthands.gap(tokens.spacingHorizontalS) },
    hiddenColor: { position: "absolute", width: 0, height: 0, opacity: 0, ...shorthands.border(0), ...shorthands.padding(0) },
});

export const ColorPicker: React.FC<ColorPickerProps> = (p) => {
    const styles = useStyles();
    const current = normalizeHex(p.value);
    const [text, setText] = React.useState(current ?? "");
    const [error, setError] = React.useState<string | undefined>();
    const [open, setOpen] = React.useState(false);
    const editing = React.useRef(false);
    const nativePicker = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        if (!editing.current) {
            setText(current ?? "");
            setError(undefined);
        }
    }, [current]);

    // The native picker fires "input" while dragging and "change" once when it closes: save only on "change".
    React.useEffect(() => {
        const el = nativePicker.current;
        if (!el) return;
        const onChange = () => save(normalizeHex(el.value));
        el.addEventListener("change", onChange);
        return () => el.removeEventListener("change", onChange);
    });

    const save = (hex: string | null) => {
        setText(hex ?? "");
        setError(undefined);
        if (hex !== current) p.onChange(hex);
    };

    const validate = (t: string): { hex: string | null; error?: string } => {
        if (!t.trim()) return { hex: null };
        const hex = normalizeHex(t);
        if (!hex) return { hex: null, error: p.getString("Error_Invalid") };
        if (!p.allowCustom && !p.palette.includes(hex)) return { hex: null, error: p.getString("Error_NotInPalette") };
        return { hex };
    };

    const commitText = () => {
        editing.current = false;
        const r = validate(text);
        if (r.error) return setError(r.error);
        save(r.hex);
    };

    const shown = editing.current ? normalizeHex(text) ?? current : current;
    const locked = p.disabled || p.masked;

    const swatchTrigger = (
        <Button
            className={mergeClasses(styles.swatchButton, !shown && styles.empty)}
            // Inline so the transparent button's hover/open states can't remove the border or colour
            style={{ border: `1px solid ${tokens.colorNeutralStroke1}`, ...(shown ? { backgroundColor: shown } : {}) }}
            aria-label={`${p.getString("Open_Palette")}${shown ? ` (${shown})` : ""}`}
            disabled={locked}
            appearance="transparent"
        />
    );

    return (
        <FluentProvider theme={p.theme} className={styles.root}>
            <Field validationState={error ? "error" : "none"} validationMessage={error}>
                <Input
                    className={styles.input}
                    appearance={p.appearance}
                    value={p.masked ? "****" : text}
                    placeholder="---"
                    disabled={locked}
                    readOnly={!p.allowCustom}
                    spellCheck={false}
                    maxLength={7}
                    onClick={() => !p.allowCustom && !locked && setOpen(true)}
                    contentBefore={
                        <Popover open={open} onOpenChange={(_, d) => setOpen(d.open)} trapFocus positioning="below-start">
                            <PopoverTrigger disableButtonEnhancement>{swatchTrigger}</PopoverTrigger>
                            <PopoverSurface className={styles.surface} aria-label={p.getString("Open_Palette")}>
                                <div className={styles.grid} role="group" aria-label={p.getString("Open_Palette")}>
                                    {p.palette.map((hex) => (
                                        <Button
                                            key={hex}
                                            className={mergeClasses(styles.swatch, hex === current && styles.selected)}
                                            style={{ backgroundColor: hex, color: readableOn(hex) }}
                                            aria-label={hex}
                                            aria-pressed={hex === current}
                                            title={hex}
                                            onClick={() => {
                                                save(hex);
                                                setOpen(false);
                                            }}
                                        >
                                            {hex === current ? "✓" : ""}
                                        </Button>
                                    ))}
                                </div>
                                <div className={styles.actions}>
                                    {p.allowCustom ? (
                                        <Button
                                            size="small"
                                            onClick={() => {
                                                const el = nativePicker.current;
                                                if (!el) return;
                                                el.value = (current ?? "#000000").toLowerCase();
                                                setOpen(false);
                                                el.click();
                                            }}
                                        >
                                            {p.getString("Custom_Button")}
                                        </Button>
                                    ) : (
                                        <span />
                                    )}
                                    <Button
                                        size="small"
                                        appearance="subtle"
                                        onClick={() => {
                                            save(null);
                                            setOpen(false);
                                        }}
                                    >
                                        {p.getString("Clear_Button")}
                                    </Button>
                                </div>
                            </PopoverSurface>
                        </Popover>
                    }
                    onFocus={() => (editing.current = p.allowCustom)}
                    onChange={(_, d) => {
                        editing.current = true;
                        setText(d.value);
                        if (error) setError(validate(d.value).error);
                    }}
                    onBlur={() => p.allowCustom && commitText()}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") commitText();
                        if (e.key === "Escape") {
                            setText(current ?? "");
                            setError(undefined);
                        }
                    }}
                />
            </Field>
            {/* The browser's own full colour picker. Outside the popover, so it survives the popover closing. */}
            <input
                ref={nativePicker}
                type="color"
                className={styles.hiddenColor}
                tabIndex={-1}
                aria-hidden
                defaultValue={(current ?? "#000000").toLowerCase()}
            />
        </FluentProvider>
    );
};
