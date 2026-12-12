import * as React from "react";
import { Button, Caption1, makeStyles, mergeClasses, tokens } from "@fluentui/react-components";
import { addDays, addMonths, Block, blocked, clamp, cmp, Day, daysInMonth, isoWeek, monthGrid, rotate, same, weekday } from "./dates";

export interface CalendarNames {
    months: string[];
    days: string[];
    shortestDays: string[];
}

export interface CalendarProps {
    value?: Day;
    today: Day;
    min?: Day;
    max?: Day;
    firstDayOfWeek: number;
    showWeeks: boolean;
    names: CalendarNames;
    /** Why a day can't be picked, or undefined when it can. */
    reason: (block: Block) => string | undefined;
    getString: (key: string) => string;
    onPick: (d: Day) => void;
}

const useStyles = makeStyles({
    root: { display: "flex", flexDirection: "column", rowGap: tokens.spacingVerticalS, width: "max-content" },
    header: { display: "flex", alignItems: "center", justifyContent: "space-between", columnGap: tokens.spacingHorizontalS },
    title: { fontWeight: tokens.fontWeightSemibold, fontSize: tokens.fontSizeBase300 },
    table: { borderCollapse: "collapse" },
    th: { width: "32px", height: "28px", fontWeight: tokens.fontWeightRegular, fontSize: tokens.fontSizeBase200, color: tokens.colorNeutralForeground3, textAlign: "center" },
    week: { width: "32px", fontSize: tokens.fontSizeBase100, color: tokens.colorNeutralForeground3, textAlign: "center" },
    td: { padding: "1px" },
    day: {
        width: "32px",
        height: "32px",
        padding: 0,
        cursor: "pointer",
        fontFamily: "inherit",
        fontSize: tokens.fontSizeBase300,
        color: tokens.colorNeutralForeground1,
        backgroundColor: "transparent",
        borderRadius: tokens.borderRadiusCircular,
        ":hover": { backgroundColor: tokens.colorNeutralBackground1Hover },
        ":focus-visible": { outline: `2px solid ${tokens.colorStrokeFocus2}`, outlineOffset: "1px" },
    },
    other: { color: tokens.colorNeutralForeground3 },
    today: { boxShadow: `inset 0 0 0 1px ${tokens.colorBrandStroke1}`, fontWeight: tokens.fontWeightSemibold },
    selected: {
        backgroundColor: tokens.colorBrandBackground,
        color: tokens.colorNeutralForegroundOnBrand,
        ":hover": { backgroundColor: tokens.colorBrandBackgroundHover },
    },
    blocked: {
        cursor: "not-allowed",
        color: tokens.colorNeutralForegroundDisabled,
        textDecorationLine: "line-through",
        ":hover": { backgroundColor: "transparent" },
    },
    footer: { display: "flex", alignItems: "center", justifyContent: "flex-end" },
    // As wide as the calendar, never wider: width 0 with min-width 100% wraps the text instead of growing the box.
    message: { color: tokens.colorPaletteRedForeground1, width: 0, minWidth: "100%" },
});

const keyOf = (d: Day) => `${d.y}-${d.m}-${d.d}`;

export const Calendar: React.FC<CalendarProps> = (p) => {
    const styles = useStyles();
    const s = p.getString;
    const [focus, setFocus] = React.useState<Day>(() => p.value ?? clamp(p.today, p.min, p.max));
    const [message, setMessage] = React.useState<string>();
    const [keyboard, setKeyboard] = React.useState(true); // focus the day on open
    const buttons = React.useRef(new Map<string, HTMLButtonElement>());

    React.useEffect(() => {
        if (!keyboard) return;
        // After the pop-up's focus trap, which moves focus to its first button when it opens.
        const id = window.setTimeout(() => buttons.current.get(keyOf(focus))?.focus(), 0);
        return () => window.clearTimeout(id);
    }, [focus, keyboard]);

    const weeks = monthGrid(focus.y, focus.m, p.firstDayOfWeek);
    const dayNames = rotate(p.names.shortestDays, p.firstDayOfWeek);
    const fullDayNames = rotate(p.names.days, p.firstDayOfWeek);
    const monthTitle = `${p.names.months[focus.m] ?? focus.m + 1} ${focus.y}`;
    const prevLast = addDays({ y: focus.y, m: focus.m, d: 1 }, -1);
    const nextFirst = addDays({ y: focus.y, m: focus.m, d: daysInMonth(focus.y, focus.m) }, 1);

    const label = (d: Day) => `${p.names.days[weekday(d)] ?? ""} ${d.d} ${p.names.months[d.m] ?? d.m + 1} ${d.y}`.trim();

    const pick = (d: Day) => {
        const why = p.reason(blocked(d, p.min, p.max));
        if (why) {
            setMessage(why);
            setFocus(d);
            return;
        }
        p.onPick(d);
    };

    const move = (d: Day) => {
        setKeyboard(true);
        setMessage(undefined);
        setFocus(d);
    };

    const onKeyDown = (e: React.KeyboardEvent) => {
        const k = e.key;
        let next: Day | undefined;
        if (k === "ArrowLeft") next = addDays(focus, -1);
        else if (k === "ArrowRight") next = addDays(focus, 1);
        else if (k === "ArrowUp") next = addDays(focus, -7);
        else if (k === "ArrowDown") next = addDays(focus, 7);
        else if (k === "PageUp") next = addMonths(focus, e.shiftKey ? -12 : -1);
        else if (k === "PageDown") next = addMonths(focus, e.shiftKey ? 12 : 1);
        else if (k === "Home") next = addDays(focus, -((weekday(focus) - p.firstDayOfWeek + 7) % 7));
        else if (k === "End") next = addDays(focus, 6 - ((weekday(focus) - p.firstDayOfWeek + 7) % 7));
        if (next) {
            e.preventDefault();
            move(next);
        }
    };

    const todayWhy = p.reason(blocked(p.today, p.min, p.max));

    return (
        <div className={styles.root}>
            <div className={styles.header}>
                <Button
                    appearance="subtle"
                    size="small"
                    icon={<Chevron left />}
                    aria-label={s("Prev_Month")}
                    title={s("Prev_Month")}
                    disabled={!!p.min && cmp(prevLast, p.min) < 0}
                    onClick={() => {
                        setKeyboard(false);
                        setMessage(undefined);
                        setFocus(clamp(addMonths(focus, -1), p.min, undefined));
                    }}
                />
                <span className={styles.title} aria-live="polite">
                    {monthTitle}
                </span>
                <Button
                    appearance="subtle"
                    size="small"
                    icon={<Chevron />}
                    aria-label={s("Next_Month")}
                    title={s("Next_Month")}
                    disabled={!!p.max && cmp(nextFirst, p.max) > 0}
                    onClick={() => {
                        setKeyboard(false);
                        setMessage(undefined);
                        setFocus(clamp(addMonths(focus, 1), undefined, p.max));
                    }}
                />
            </div>
            <table className={styles.table} role="grid" aria-label={monthTitle} onKeyDown={onKeyDown}>
                <thead>
                    <tr>
                        {p.showWeeks && (
                            <th className={styles.week} scope="col" abbr={s("Week_Header_Long")}>
                                {s("Week_Header")}
                            </th>
                        )}
                        {dayNames.map((n, i) => (
                            <th key={i} className={styles.th} scope="col" abbr={fullDayNames[i]}>
                                {n}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {weeks.map((week) => (
                        <tr key={keyOf(week[0])}>
                            {p.showWeeks && (
                                // The ISO week of the row's Thursday, whatever day the week starts on.
                                <td className={styles.week} aria-label={s("Week_Label").replace("{0}", String(isoWeek(week.find((d) => weekday(d) === 4) ?? week[3])))}>
                                    {isoWeek(week.find((d) => weekday(d) === 4) ?? week[3])}
                                </td>
                            )}
                            {week.map((d) => {
                                const block = blocked(d, p.min, p.max);
                                const why = p.reason(block);
                                const isFocus = same(d, focus);
                                const isSelected = same(d, p.value);
                                const isToday = same(d, p.today);
                                return (
                                    <td key={keyOf(d)} className={styles.td} role="gridcell" aria-selected={isSelected}>
                                        <button
                                            type="button"
                                            ref={(el) => {
                                                if (el) buttons.current.set(keyOf(d), el);
                                                else buttons.current.delete(keyOf(d));
                                            }}
                                            tabIndex={isFocus ? 0 : -1}
                                            className={mergeClasses(
                                                styles.day,
                                                d.m !== focus.m && styles.other,
                                                isToday && styles.today,
                                                isSelected && styles.selected,
                                                !!block && styles.blocked,
                                            )}
                                            style={{ border: "none" }}
                                            aria-disabled={block ? true : undefined}
                                            aria-current={isToday ? "date" : undefined}
                                            aria-label={why ? `${label(d)}. ${why}` : label(d)}
                                            title={why}
                                            onClick={() => {
                                                setKeyboard(false);
                                                pick(d);
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    pick(d);
                                                }
                                            }}
                                        >
                                            {d.d}
                                        </button>
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
            <Caption1 className={styles.message} role="status">
                {message}
            </Caption1>
            <div className={styles.footer}>
                <Button
                    appearance="subtle"
                    size="small"
                    disabledFocusable={!!todayWhy}
                    title={todayWhy}
                    onClick={() => {
                        setKeyboard(true);
                        pick(p.today);
                    }}
                >
                    {s("Today")}
                </Button>
            </div>
        </div>
    );
};

export const Chevron: React.FC<{ left?: boolean }> = ({ left }) => (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d={left ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const CalendarIcon: React.FC = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.3" />
        <path d="M2 6.5h12M5 1.5v3M11 1.5v3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
);

export const DismissIcon: React.FC = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
);
