// Colour rules for the Colorized Grid. Pure functions, so they can be unit-tested.
//
// A rule is  condition=colour  or  condition=colour:Label , separated by ";".
//   Active=green              text equals (ignoring case and accents)
//   ~urgent=red               text contains
//   >1000=green  <=0=red      number compare (>, >=, <, <=, =)
//   10..50=yellow             number range (inclusive)
//   <today=red:Overdue        date compare with today, today+7, today-30
//   (empty)=grey:Not set      no value
//   *=blue                    anything else (put it last)
// The first rule that matches wins. Colours: red, green, yellow, orange, blue, purple, teal, pink, grey, or #rrggbb.

export interface Rule {
    source: string; // the condition as written
    colour: string; // a name from COLOURS or #rrggbb
    label: string; // shown in the legend; the condition when no label is given
    test: (raw: unknown, text: string, today: Date) => boolean;
}

export const COLOURS = ["red", "green", "yellow", "orange", "blue", "purple", "teal", "pink", "grey"];

export function fold(s: string): string {
    return s
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .trim()
        .toLowerCase();
}

/** "gray" is "grey"; #abc becomes #aabbcc; unknown names give "". */
export function normaliseColour(c: string): string {
    const t = c.trim().toLowerCase();
    if (t === "gray") return "grey";
    if (COLOURS.includes(t)) return t;
    const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(t);
    if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
    return /^#[0-9a-f]{6}$/.test(t) ? t : "";
}

/** A number from a raw data set value (numbers, money, numeric text). */
export function asNumber(raw: unknown): number | null {
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
    if (typeof raw === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(raw)) return Number(raw);
    return null;
}

/** Days since 1970 for a Date or ISO date text, in local time; null when it isn't a date. */
export function asDay(raw: unknown): number | null {
    let d: Date | null = null;
    if (raw instanceof Date) d = raw;
    else if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2}/.test(raw)) d = new Date(raw.length === 10 ? raw + "T00:00:00" : raw);
    if (!d || isNaN(d.getTime())) return null;
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

const COMPARE = /^(>=|<=|>|<|=)\s*(.+)$/;
const TODAY = /^today\s*(?:([+-])\s*(\d+))?$/i;
const RANGE = /^(-?\d+(?:\.\d+)?)\s*\.\.\s*(-?\d+(?:\.\d+)?)$/;

function compare(op: string, a: number, b: number): boolean {
    switch (op) {
        case ">":
            return a > b;
        case ">=":
            return a >= b;
        case "<":
            return a < b;
        case "<=":
            return a <= b;
        default:
            return a === b;
    }
}

function isEmpty(raw: unknown, text: string): boolean {
    return (raw === null || raw === undefined || raw === "") && !text.trim();
}

function makeTest(condition: string): Rule["test"] | null {
    const c = condition.trim();
    if (!c) return null;
    if (c === "*") return () => true;
    if (/^\(empty\)$/i.test(c)) return (raw, text) => isEmpty(raw, text);
    if (c.startsWith("~")) {
        const part = fold(c.slice(1));
        return part ? (_, text) => fold(text).includes(part) : null;
    }
    const range = RANGE.exec(c);
    if (range) {
        const lo = Math.min(Number(range[1]), Number(range[2]));
        const hi = Math.max(Number(range[1]), Number(range[2]));
        return (raw) => {
            const n = asNumber(raw);
            return n !== null && n >= lo && n <= hi;
        };
    }
    const cmp = COMPARE.exec(c);
    if (cmp) {
        const [, op, rhs] = cmp;
        const t = TODAY.exec(rhs.trim());
        if (t) {
            const offset = t[2] ? Number(t[2]) * (t[1] === "-" ? -1 : 1) : 0;
            return (raw, _text, today) => {
                const d = asDay(raw);
                const base = asDay(today);
                return d !== null && base !== null && compare(op, d, base + offset);
            };
        }
        const n = asNumber(rhs);
        if (n !== null) {
            return (raw) => {
                const v = asNumber(raw);
                return v !== null && compare(op, v, n);
            };
        }
        if (op === "=") {
            const want = fold(rhs);
            return (_, text) => fold(text) === want;
        }
        return null;
    }
    const t = TODAY.exec(c);
    if (t) return makeTest(`=${c}`);
    const want = fold(c);
    return (_, text) => fold(text) === want;
}

/** Reads the rules setting. Rules that can't be read are returned in `bad`, so the control can say which. */
export function parseRules(text: string | null | undefined): { rules: Rule[]; bad: string[] } {
    const rules: Rule[] = [];
    const bad: string[] = [];
    for (const part of (text ?? "").split(/;|\n/)) {
        const p = part.trim();
        if (!p) continue;
        const split = splitRule(p);
        if (!split) {
            bad.push(p);
            continue;
        }
        const colour = normaliseColour(split.colour);
        const test = makeTest(split.condition);
        if (!colour || !test) {
            bad.push(p);
            continue;
        }
        rules.push({ source: split.condition.trim(), colour, label: split.label || split.condition.trim(), test });
    }
    return { rules, bad };
}

/** Splits "cond=colour:Label" at the "=" that is followed by a colour, so conditions may contain "=" (">=5"). */
export function splitRule(p: string): { condition: string; colour: string; label: string } | null {
    for (let i = p.length - 1; i >= 0; i--) {
        if (p[i] !== "=") continue;
        const rest = p.slice(i + 1);
        const m = /^\s*(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?|[a-zA-Z]+)\s*(?::\s*(.*))?$/.exec(rest);
        if (m && normaliseColour(m[1]) && i > 0) return { condition: p.slice(0, i), colour: m[1], label: (m[2] ?? "").trim() };
    }
    return null;
}

/** The first rule the value matches, if any. */
export function firstMatch(rules: Rule[], raw: unknown, text: string, today = new Date()): Rule | undefined {
    return rules.find((r) => {
        try {
            return r.test(raw, text, today);
        } catch {
            return false;
        }
    });
}

/** Black or white text, whichever reads better on the given #rrggbb background. */
export function textOn(hex: string): string {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const lum = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    return lum > 0.179 ? "#000000" : "#ffffff";
}
