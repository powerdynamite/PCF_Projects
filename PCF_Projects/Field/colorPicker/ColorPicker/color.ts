/** Pure colour helpers, unit tested in tests/color.test.ts. */

/** Default palette, based on Fluent UI's brand and shared colours. */
export const DEFAULT_PALETTE = [
    "#0F6CBD", "#0078D4", "#00B7C3", "#038387", "#107C10", "#498205", "#8CBD18", "#FDE300",
    "#F7630C", "#DA3B01", "#D13438", "#C50F1F", "#E3008C", "#881798", "#5C2E91", "#4F6BED",
    "#8E562E", "#8A8886", "#616161", "#242424", "#FFFFFF",
];

/**
 * Normalises what a user typed or a field holds to "#RRGGBB" (upper case).
 * Accepts #RGB, #RRGGBB, with or without "#", in any case, with spaces around it.
 * Returns null when it isn't a colour.
 */
export function normalizeHex(input: string | null | undefined): string | null {
    if (!input) return null;
    let s = input.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.split("").map((c) => c + c).join("");
    if (!/^[0-9a-f]{6}$/i.test(s)) return null;
    return "#" + s.toUpperCase();
}

/** Parses the Palette property: hex codes separated by commas, semicolons, spaces or new lines. Invalid entries are skipped. */
export function parsePalette(input: string | null | undefined): string[] {
    if (!input || !input.trim()) return DEFAULT_PALETTE;
    const seen = new Set<string>();
    for (const part of input.split(/[\s,;]+/)) {
        const hex = normalizeHex(part);
        if (hex) seen.add(hex);
    }
    return seen.size ? Array.from(seen) : DEFAULT_PALETTE;
}

/** Relative luminance (WCAG) of a #RRGGBB colour. */
export function luminance(hex: string): number {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Black or white, whichever is more readable on the given colour (for the check mark on a swatch). */
export function readableOn(hex: string): "#000000" | "#FFFFFF" {
    const l = luminance(hex);
    return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#000000" : "#FFFFFF";
}
