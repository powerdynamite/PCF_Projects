// Logic with no React or PCF dependencies, so it can be unit-tested with node --test.

export type Separator = "comma" | "semicolon";

const SEP: Record<Separator, string> = { comma: ", ", semicolon: "; " };

/** Splits text on commas, semicolons and line breaks into trimmed, non-empty tags. */
export function splitTags(text: string | null | undefined): string[] {
    return (text ?? "")
        .split(/[,;\r\n\t]+/)
        .map((t) => t.trim().replace(/\s+/g, " "))
        .filter(Boolean);
}

const key = (t: string) => t.toLocaleLowerCase();

/** Tags stored in the column, without duplicates (ignoring case; the first spelling wins). */
export function readTags(value: string | null | undefined): string[] {
    const seen = new Set<string>();
    return splitTags(value).filter((t) => (seen.has(key(t)) ? false : (seen.add(key(t)), true)));
}

/** The column value for a list of tags; null when there are none, so the column is cleared. */
export function writeTags(tags: string[], separator: Separator): string | null {
    return tags.length ? tags.join(SEP[separator]) : null;
}

export interface AddResult {
    tags: string[];
    added: string[];
    duplicates: string[];
    /** Tags left out because of the maximum number of tags or the column's length. */
    dropped: string[];
}

/**
 * Adds typed or pasted text ("a, b; c" adds three tags). Duplicates are ignored, ignoring case.
 * Stops at `max` tags (0 = no limit) and at the column's maximum length.
 */
export function addTags(current: string[], text: string, separator: Separator, max = 0, maxLength = 0): AddResult {
    const tags = [...current];
    const have = new Set(tags.map(key));
    const res: AddResult = { tags, added: [], duplicates: [], dropped: [] };
    for (const t of splitTags(text)) {
        if (have.has(key(t))) {
            res.duplicates.push(t);
            continue;
        }
        const next = [...tags, t];
        const tooMany = max > 0 && next.length > max;
        const tooLong = maxLength > 0 && (writeTags(next, separator) ?? "").length > maxLength;
        if (tooMany || tooLong) {
            res.dropped.push(t);
            continue;
        }
        tags.push(t);
        have.add(key(t));
        res.added.push(t);
    }
    return res;
}

export function removeTag(current: string[], tag: string): string[] {
    return current.filter((t) => key(t) !== key(tag));
}

/** Suggestions that contain the typed text and aren't chosen yet; those starting with it first. */
export function suggest(options: string[], chosen: string[], query: string, limit = 8): string[] {
    const have = new Set(chosen.map(key));
    const q = key(query.trim());
    const list = options.filter((o) => !have.has(key(o)) && (!q || key(o).includes(q)));
    list.sort((a, b) => Number(!key(a).startsWith(q)) - Number(!key(b).startsWith(q)));
    return list.slice(0, limit);
}
