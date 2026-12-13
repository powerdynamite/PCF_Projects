import * as React from "react";
import { Combobox, Field, FluentProvider, makeStyles, Option, Theme, tokens } from "@fluentui/react-components";
import { DateField, DateFieldProps } from "./DateField";
import { Day, format, parseTime, timeSteps, Wall } from "./dates";

export interface DateTimeViewProps extends Omit<DateFieldProps, "value" | "onChange" | "onProblem" | "min" | "max"> {
    value?: Wall;
    timePattern: string;
    step: number;
    /** Shown under the field, e.g. when the user's Dataverse time zone differs from this computer's. */
    note?: string;
    theme: Theme;
    onChange: (w: Wall | undefined) => void;
}

const useStyles = makeStyles({
    row: { display: "flex", flexWrap: "wrap", columnGap: tokens.spacingHorizontalS, rowGap: tokens.spacingVerticalXS, width: "100%" },
    date: { flexGrow: 3, flexBasis: "160px", minWidth: "160px" },
    time: { flexGrow: 2, flexBasis: "120px", minWidth: "120px" },
    combo: { width: "100%", minWidth: "120px" },
    listbox: { maxHeight: "260px" },
});

export const DateTimeView: React.FC<DateTimeViewProps> = (p) => {
    const styles = useStyles();
    const s = p.getString;
    const [problem, setProblem] = React.useState<string>();
    const [timeDraft, setTimeDraft] = React.useState<string>();

    const showTime = (h: number, min: number) => format({ ...p.today, h, min }, p.timePattern, p.names);
    const current = p.value ? showTime(p.value.h, p.value.min) : "";
    const currentMinutes = p.value ? p.value.h * 60 + p.value.min : undefined;
    React.useEffect(() => setTimeDraft(undefined), [current]);

    const options = React.useMemo(() => timeSteps(p.step).map((t) => ({ t, text: showTime(Math.floor(t / 60), t % 60) })), [p.step, p.timePattern, p.names]);

    const setTime = (h: number, min: number) => {
        const d: Day = p.value ?? p.today;
        setTimeDraft(undefined);
        setProblem(undefined);
        p.onChange({ y: d.y, m: d.m, d: d.d, h, min });
    };

    const commitTyped = () => {
        if (timeDraft === undefined) return;
        const text = timeDraft.trim();
        if (!text && !p.value) {
            setTimeDraft(undefined);
            setProblem(undefined);
            return;
        }
        const t = parseTime(text, p.names);
        if (!t) {
            setProblem(s("Bad_Time").replace("{0}", text).replace("{1}", showTime(9, 30)));
            return;
        }
        setTime(t.h, t.min);
    };

    const disabled = p.disabled || p.masked;

    return (
        <FluentProvider theme={p.theme} style={{ width: "100%", background: "transparent" }}>
            <Field hint={disabled ? undefined : p.note} validationState={problem ? "error" : "none"} validationMessage={problem}>
                <div className={styles.row}>
                    <div className={styles.date}>
                        <DateField
                            {...p}
                            ariaLabel={`${p.ariaLabel} ${s("Date_Part")}`}
                            onProblem={setProblem}
                            onChange={(d) => {
                                if (!d) p.onChange(undefined);
                                else p.onChange({ ...d, h: p.value?.h ?? 0, min: p.value?.min ?? 0 });
                            }}
                        />
                    </div>
                    <div className={styles.time}>
                        <Combobox
                            className={styles.combo}
                            freeform
                            disabled={disabled}
                            aria-label={`${p.ariaLabel} ${s("Time_Part")}`}
                            placeholder={p.masked ? "***" : s("Time_Placeholder")}
                            value={p.masked ? "***" : timeDraft ?? current}
                            selectedOptions={currentMinutes !== undefined ? [String(currentMinutes)] : []}
                            onChange={(e) => setTimeDraft(e.target.value)}
                            onOptionSelect={(_, d) => {
                                // Tab or a click outside also "selects" the highlighted option: typed text that reads as a time wins.
                                const typed = timeDraft !== undefined ? parseTime(timeDraft, p.names) : undefined;
                                if (typed) {
                                    setTime(typed.h, typed.min);
                                    return;
                                }
                                if (d.optionValue === undefined) return;
                                const t = Number(d.optionValue);
                                setTime(Math.floor(t / 60), t % 60);
                            }}
                            onBlur={commitTyped}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && timeDraft !== undefined) commitTyped();
                            }}
                            // Keep the list under (or over) the box: a full day of times doesn't fit either way, and
                            // Fluent then moved it beside the box. autoSize shrinks it to the room there is.
                            positioning={{ position: "below", align: "start", autoSize: "height", fallbackPositions: ["above-start"] }}
                            listbox={{ className: styles.listbox }}
                        >
                            {options.map((o) => (
                                <Option key={o.t} value={String(o.t)} text={o.text}>
                                    {o.text}
                                </Option>
                            ))}
                        </Combobox>
                    </div>
                </div>
            </Field>
        </FluentProvider>
    );
};
