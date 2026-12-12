import * as React from "react";
import { Button, Input, makeStyles, Popover, PopoverSurface, PopoverTrigger, tokens } from "@fluentui/react-components";
import { Calendar, CalendarIcon, CalendarNames, DismissIcon } from "./Calendar";
import { Block, blocked, Day, format, Names, parseDate } from "./dates";

export interface DateFieldProps {
    value?: Day;
    today: Day;
    min?: Day;
    max?: Day;
    pattern: string;
    names: Names & CalendarNames;
    firstDayOfWeek: number;
    showWeeks: boolean;
    disabled: boolean;
    masked: boolean;
    ariaLabel: string;
    getString: (key: string) => string;
    /** Called with the new day, or undefined to clear. */
    onChange: (d: Day | undefined) => void;
    /** Reports a typing problem (or undefined when it is gone) so the parent can show it. */
    onProblem: (message: string | undefined) => void;
}

const useStyles = makeStyles({
    input: { width: "100%", minWidth: "160px" },
    after: { display: "flex", alignItems: "center", columnGap: "2px", marginRight: `calc(-1 * ${tokens.spacingHorizontalXS})` },
    surface: { padding: tokens.spacingHorizontalM },
});

/** Why a day can't be picked, in the user's date format. */
export function reasonFor(block: Block, min: Day | undefined, max: Day | undefined, show: (d: Day) => string, s: (k: string) => string): string | undefined {
    if (block === "before" && min) return s("Before_Min").replace("{0}", show(min));
    if (block === "after" && max) return s("After_Max").replace("{0}", show(max));
    return undefined;
}

export const DateField: React.FC<DateFieldProps> = (p) => {
    const styles = useStyles();
    const s = p.getString;
    const show = React.useCallback((d: Day) => format(d, p.pattern, p.names), [p.pattern, p.names]);
    const [draft, setDraft] = React.useState<string>();
    const [open, setOpen] = React.useState(false);
    const reason = (block: Block) => reasonFor(block, p.min, p.max, show, s);

    // A new value from the form replaces whatever was being typed.
    const valueKey = p.value ? show(p.value) : "";
    React.useEffect(() => setDraft(undefined), [valueKey]);

    const commit = () => {
        if (draft === undefined) return;
        const text = draft.trim();
        if (!text) {
            setDraft(undefined);
            p.onProblem(undefined);
            if (p.value) p.onChange(undefined);
            return;
        }
        const d = parseDate(text, p.pattern, p.today, p.names);
        if (!d) {
            p.onProblem(s("Bad_Date").replace("{0}", text).replace("{1}", show(p.today)));
            return;
        }
        const why = reason(blocked(d, p.min, p.max));
        if (why) {
            p.onProblem(why);
            return;
        }
        setDraft(undefined);
        p.onProblem(undefined);
        p.onChange(d);
    };

    if (p.masked) {
        return <Input className={styles.input} value="***" disabled aria-label={p.ariaLabel} />;
    }

    return (
        <Input
            className={styles.input}
            value={draft ?? (p.value ? show(p.value) : "")}
            placeholder={s("Placeholder").replace("{0}", p.pattern)}
            disabled={p.disabled}
            aria-label={p.ariaLabel}
            onChange={(_, d) => setDraft(d.value)}
            onBlur={commit}
            onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "ArrowDown" && e.altKey) {
                    e.preventDefault();
                    setOpen(true);
                }
            }}
            contentAfter={
                p.disabled ? undefined : (
                    <span className={styles.after}>
                        {p.value && (
                            <Button
                                appearance="transparent"
                                size="small"
                                icon={<DismissIcon />}
                                aria-label={s("Clear")}
                                title={s("Clear")}
                                onClick={() => {
                                    setDraft(undefined);
                                    p.onProblem(undefined);
                                    p.onChange(undefined);
                                }}
                            />
                        )}
                        <Popover open={open} onOpenChange={(_, d) => setOpen(d.open)} positioning="below-end" trapFocus>
                            <PopoverTrigger disableButtonEnhancement>
                                <Button appearance="transparent" size="small" icon={<CalendarIcon />} aria-label={s("Open_Calendar")} title={s("Open_Calendar")} />
                            </PopoverTrigger>
                            <PopoverSurface className={styles.surface} aria-label={s("Open_Calendar")}>
                                <Calendar
                                    value={p.value}
                                    today={p.today}
                                    min={p.min}
                                    max={p.max}
                                    firstDayOfWeek={p.firstDayOfWeek}
                                    showWeeks={p.showWeeks}
                                    names={p.names}
                                    reason={reason}
                                    getString={s}
                                    onPick={(d) => {
                                        setOpen(false);
                                        setDraft(undefined);
                                        p.onProblem(undefined);
                                        p.onChange(d);
                                    }}
                                />
                            </PopoverSurface>
                        </Popover>
                    </span>
                )
            }
        />
    );
};

/** "Pick a date from 12 Dec 2026 to 11 Jan 2027." or undefined when there are no limits. */
export function rangeHint(min: Day | undefined, max: Day | undefined, show: (d: Day) => string, s: (k: string) => string): string | undefined {
    if (min && max) return s("Range_Both").replace("{0}", show(min)).replace("{1}", show(max));
    if (min) return s("Range_Min").replace("{0}", show(min));
    if (max) return s("Range_Max").replace("{0}", show(max));
    return undefined;
}
