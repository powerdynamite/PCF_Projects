// Calendar, formatting and time zone helpers. No React and no PCF types, so they can be unit tested.
// All day arithmetic is done in UTC so daylight saving changes never move a day.

/** A calendar day. The month is 0-11, as in JavaScript dates. */
export interface Day {
    y: number;
    m: number;
    d: number;
}

/** A wall-clock date and time. */
export interface Wall extends Day {
    h: number;
    min: number;
}

export type Block = "before" | "after" | undefined;

export function day(y: number, m: number, d: number): Day {
    const t = new Date(Date.UTC(2000, 0, 1));
    t.setUTCFullYear(y, m, d);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}

export const addDays = (x: Day, n: number): Day => day(x.y, x.m, x.d + n);

/** Same day of the month, or the month's last day when it is shorter. */
export function addMonths(x: Day, n: number): Day {
    const first = day(x.y, x.m + n, 1);
    return day(first.y, first.m, Math.min(x.d, daysInMonth(first.y, first.m)));
}

export const daysInMonth = (y: number, m: number): number => day(y, m + 1, 0).d;

export const cmp = (a: Day, b: Day): number => a.y - b.y || a.m - b.m || a.d - b.d;

export const same = (a?: Day, b?: Day): boolean => !!a && !!b && cmp(a, b) === 0;

/** 0 = Sunday ... 6 = Saturday. */
export function weekday(x: Day): number {
    const t = new Date(Date.UTC(2000, 0, 1));
    t.setUTCFullYear(x.y, x.m, x.d);
    return t.getUTCDay();
}

/** ISO 8601 week number: weeks start on Monday and week 1 holds the year's first Thursday. */
export function isoWeek(x: Day): number {
    const thursday = addDays(x, 3 - ((weekday(x) + 6) % 7));
    const jan1 = day(thursday.y, 0, 1);
    const daysSince = Math.round((stamp(thursday) - stamp(jan1)) / 86400000);
    return 1 + Math.floor(daysSince / 7);
}

/** Six weeks of days covering the month, starting on the user's first day of the week. */
export function monthGrid(y: number, m: number, firstDayOfWeek: number): Day[][] {
    const first = day(y, m, 1);
    let cursor = addDays(first, -((weekday(first) - firstDayOfWeek + 7) % 7));
    const weeks: Day[][] = [];
    for (let w = 0; w < 6; w++) {
        const week: Day[] = [];
        for (let i = 0; i < 7; i++) {
            week.push(cursor);
            cursor = addDays(cursor, 1);
        }
        weeks.push(week);
    }
    return weeks;
}

/** Day names in the order the calendar shows them. */
export const rotate = <T>(names: T[], firstDayOfWeek: number): T[] => [...names.slice(firstDayOfWeek), ...names.slice(0, firstDayOfWeek)];

/** A limit: a whole number counts days from today (0 = today, -7 = a week ago); a date is used as it is. */
export function bound(raw: unknown, today: Day, read: (v: Date) => Day): Day | undefined {
    if (typeof raw === "number" && Number.isFinite(raw)) return addDays(today, Math.trunc(raw));
    if (raw instanceof Date && !Number.isNaN(raw.getTime())) return read(raw);
    return undefined;
}

export function blocked(x: Day, min?: Day, max?: Day): Block {
    if (min && cmp(x, min) < 0) return "before";
    if (max && cmp(x, max) > 0) return "after";
    return undefined;
}

/** Keep a day inside the limits (used to move the keyboard focus). */
export function clamp(x: Day, min?: Day, max?: Day): Day {
    if (min && cmp(x, min) < 0) return min;
    if (max && cmp(x, max) > 0) return max;
    return x;
}

// ---------- formatting ----------

const TOKENS = /yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|tt|t|'[^']*'|"[^"]*"/g;
const pad = (n: number) => (n < 10 ? "0" : "") + n;

export interface Names {
    months?: string[];
    shortMonths?: string[];
    days?: string[];
    shortDays?: string[];
    am?: string;
    pm?: string;
}

/** Formats with a .NET style pattern such as "dd/MM/yyyy", "M/d/yyyy" or "h:mm tt". */
export function format(w: Partial<Wall> & Day, pattern: string, names: Names = {}): string {
    const h = w.h ?? 0;
    const min = w.min ?? 0;
    return pattern.replace(TOKENS, (t) => {
        switch (t) {
            case "yyyy": return String(w.y).padStart(4, "0");
            case "yy": return pad(w.y % 100);
            case "MMMM": return names.months?.[w.m] ?? String(w.m + 1);
            case "MMM": return names.shortMonths?.[w.m] ?? String(w.m + 1);
            case "MM": return pad(w.m + 1);
            case "M": return String(w.m + 1);
            case "dddd": return names.days?.[weekday(w)] ?? "";
            case "ddd": return names.shortDays?.[weekday(w)] ?? "";
            case "dd": return pad(w.d);
            case "d": return String(w.d);
            case "HH": return pad(h);
            case "H": return String(h);
            case "hh": return pad(h % 12 || 12);
            case "h": return String(h % 12 || 12);
            case "mm": return pad(min);
            case "m": return String(min);
            case "tt": return h < 12 ? names.am ?? "AM" : names.pm ?? "PM";
            case "t": return (h < 12 ? names.am ?? "AM" : names.pm ?? "PM").charAt(0);
            default: return t.slice(1, -1); // quoted text
        }
    });
}

/**
 * Reads a typed date in the order the user's pattern uses (day, month, year), with any separator.
 * Also accepts 2026-12-24, month names, and a missing year (this year).
 */
export function parseDate(text: string, pattern: string, today: Day, names: Names = {}): Day | undefined {
    const s = text.trim();
    if (!s) return undefined;
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (iso) return valid(+iso[1], +iso[2], +iso[3]);

    const order = (pattern.match(/d+|M+|y+/g) ?? ["M", "d", "y"]).map((t) => t[0]).filter((c, i, a) => a.indexOf(c) === i);
    let month: number | undefined;
    const lower = s.toLowerCase();
    const allNames = [...(names.months ?? []), ...(names.shortMonths ?? [])];
    allNames.forEach((n, i) => {
        if (month === undefined && n && lower.includes(n.toLowerCase())) month = (i % 12) + 1;
    });
    const nums = (s.match(/\d+/g) ?? []).map(Number);
    const parts: Record<string, number | undefined> = { d: undefined, M: month, y: undefined };
    const slots = order.filter((c) => !(c === "M" && month !== undefined));
    if (nums.length === 1 && slots.length >= 1 && /^\d{6}$|^\d{8}$/.test(s)) {
        // 24122026 or 241226: split by the pattern's order
        const digits = s;
        const widths: Record<string, number> = { d: 2, M: 2, y: digits.length === 8 ? 4 : 2 };
        let at = 0;
        for (const c of order) {
            parts[c] = Number(digits.slice(at, at + widths[c]));
            at += widths[c];
        }
    } else {
        if (nums.length < slots.length - 1 || nums.length > slots.length) return undefined;
        const use = nums.length === slots.length - 1 ? slots.filter((c) => c !== "y") : slots;
        if (use.length !== nums.length) return undefined;
        use.forEach((c, i) => (parts[c] = nums[i]));
    }
    let y = parts.y ?? today.y;
    if (parts.y !== undefined && y < 100) y += 2000;
    if (parts.d === undefined || parts.M === undefined) return undefined;
    return valid(y, parts.M, parts.d);
}

function valid(y: number, month1: number, d: number): Day | undefined {
    if (y < 1753 || y > 9999 || month1 < 1 || month1 > 12 || d < 1 || d > daysInMonth(y, month1 - 1)) return undefined;
    return { y, m: month1 - 1, d };
}

/** Reads a typed time: 9, 930, 9:30, 09.30, 9:30 pm, 9p, 21:30. */
export function parseTime(text: string, names: Names = {}): { h: number; min: number } | undefined {
    let s = text.trim().toLowerCase();
    if (!s) return undefined;
    let half: "am" | "pm" | undefined;
    const am = (names.am ?? "AM").toLowerCase();
    const pm = (names.pm ?? "PM").toLowerCase();
    for (const [mark, value] of [[pm, "pm"], [am, "am"], ["p.m.", "pm"], ["a.m.", "am"], ["pm", "pm"], ["am", "am"], ["p", "pm"], ["a", "am"]] as const) {
        if (mark && s.endsWith(mark)) {
            half = value;
            s = s.slice(0, -mark.length).trim();
            break;
        }
    }
    const m = /^(\d{1,2})(?:[:.\s]?(\d{2}))?$/.exec(s);
    if (!m) return undefined;
    let h = Number(m[1]);
    const min = m[2] === undefined ? 0 : Number(m[2]);
    if (min > 59) return undefined;
    if (half) {
        if (h < 1 || h > 12) return undefined;
        h = (h % 12) + (half === "pm" ? 12 : 0);
    } else if (h > 23) {
        return undefined;
    }
    return { h, min };
}

/** Minutes past midnight for each entry of the time list. */
export function timeSteps(step: number): number[] {
    const s = [5, 10, 15, 30, 60].includes(step) ? step : 30;
    const out: number[] = [];
    for (let t = 0; t < 1440; t += s) out.push(t);
    return out;
}

// ---------- time zones ----------

/**
 * How a column's value maps to what the user sees.
 * "zone": the value is an instant; show it in the user's Dataverse time zone (User Local columns).
 * "plain": the value's UTC parts are the stored date and time (Date Only and Time Zone Independent columns:
 * PCF passes 09:00 stored as 09:00Z, whatever the browser's zone).
 */
export type Mode = "zone" | "plain";

export const modeFor = (behavior: number | undefined): Mode => (behavior === 2 || behavior === 3 ? "plain" : "zone");

/** The wall clock a value shows, `offset(value)` minutes ahead of UTC. */
export function wallAt(value: Date, mode: Mode, offset: (d: Date) => number): Wall {
    if (mode === "plain") {
        return { y: value.getUTCFullYear(), m: value.getUTCMonth(), d: value.getUTCDate(), h: value.getUTCHours(), min: value.getUTCMinutes() };
    }
    const t = new Date(value.getTime() + offset(value) * 60000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), h: t.getUTCHours(), min: t.getUTCMinutes() };
}

/** The value to save for a wall clock time. Checks the offset twice so daylight saving changes land right. */
export function valueOf(w: Wall, mode: Mode, offset: (d: Date) => number): Date {
    if (mode === "plain") return new Date(Date.UTC(w.y, w.m, w.d, w.h, w.min));
    const asUtc = stamp(w) + (w.h * 60 + w.min) * 60000;
    let t = asUtc - offset(new Date(asUtc)) * 60000;
    t = asUtc - offset(new Date(t)) * 60000;
    return new Date(t);
}

/** "UTC+05:00" */
export function offsetText(minutes: number): string {
    const sign = minutes < 0 ? "-" : "+";
    const a = Math.abs(minutes);
    return `UTC${sign}${pad(Math.floor(a / 60))}:${pad(a % 60)}`;
}

function stamp(x: Day): number {
    const t = new Date(Date.UTC(2000, 0, 1));
    t.setUTCFullYear(x.y, x.m, x.d);
    return t.getTime();
}
