import * as React from "react";
import {
    Caption1,
    Combobox,
    FluentProvider,
    makeStyles,
    Option,
    Tag,
    TagGroup,
    Theme,
    tokens,
} from "@fluentui/react-components";
import { addTags, removeTag, Separator, suggest } from "./tags";

export interface TagViewProps {
    tags: string[];
    options: string[];
    separator: Separator;
    max: number;
    maxLength: number;
    allowNew: boolean;
    disabled: boolean;
    masked: boolean;
    placeholder: string;
    theme: Theme;
    getString: (key: string) => string;
    onChange: (tags: string[]) => void;
}

const useStyles = makeStyles({
    root: { width: "100%", display: "flex", flexDirection: "column", rowGap: tokens.spacingVerticalS, backgroundColor: "transparent" },
    combo: { width: "100%" },
    tags: { flexWrap: "wrap", rowGap: tokens.spacingVerticalXS },
    hint: { color: tokens.colorNeutralForeground3 },
});

export const TagView: React.FC<TagViewProps> = (p) => {
    const styles = useStyles();
    const s = p.getString;
    const [text, setText] = React.useState("");
    const [note, setNote] = React.useState("");
    const [open, setOpen] = React.useState(false);

    // Keep the newest list here: fast typing or pasting can add several tags
    // before the platform sends the saved value back.
    const [tags, setTags] = React.useState(p.tags);
    const latest = React.useRef(p.tags);
    const fromColumn = p.tags.join("\u0001");
    React.useEffect(() => {
        latest.current = p.tags;
        setTags(p.tags);
    }, [fromColumn]);
    const commit = (next: string[]) => {
        latest.current = next;
        setTags(next);
        p.onChange(next);
    };

    const full = p.max > 0 && tags.length >= p.max;
    const matches = suggest(p.options, tags, text);
    const inList = (t: string) => p.options.some((o) => o.toLocaleLowerCase() === t.toLocaleLowerCase());

    const add = (input: string) => {
        // Only tags from the list when new ones aren't allowed.
        const parts = p.allowNew ? input : input.split(/[,;\r\n\t]+/).filter((t) => inList(t.trim())).join(",");
        const r = addTags(latest.current, parts, p.separator, p.max, p.maxLength);
        const notes: string[] = [];
        if (r.duplicates.length) notes.push(s("Already_Added").replace("{0}", r.duplicates.join(", ")));
        if (r.dropped.length) notes.push(s("Limit_Reached").replace("{0}", r.dropped.join(", ")));
        if (!p.allowNew && parts !== input && input.trim()) notes.push(s("Pick_From_List"));
        setNote(notes.join(" "));
        if (r.added.length) commit(r.tags);
        setText("");
    };

    if (p.masked) return <FluentProvider theme={p.theme} className={styles.root}>****</FluentProvider>;

    return (
        <FluentProvider theme={p.theme} className={styles.root}>
            {!p.disabled && (
                <Combobox
                    className={styles.combo}
                    freeform
                    appearance="filled-darker"
                    placeholder={full ? s("Full") : p.placeholder}
                    disabled={full}
                    // The list closes once the last allowed tag is added.
                    open={open && !full}
                    onOpenChange={(_, d) => setOpen(d.open)}
                    value={text}
                    selectedOptions={[]}
                    aria-label={p.placeholder}
                    onChange={(e) => {
                        const v = (e.target as HTMLInputElement).value;
                        // Typing a comma or semicolon finishes the tag.
                        if (/[,;]/.test(v)) add(v);
                        else setText(v);
                    }}
                    onPaste={(e) => {
                        const pasted = e.clipboardData.getData("text");
                        if (/[,;\r\n\t]/.test(pasted)) {
                            e.preventDefault();
                            add(text + pasted);
                        }
                    }}
                    onKeyDown={(e) => {
                        // Enter on a highlighted suggestion is handled by onOptionSelect.
                        const typed = text.trim().toLocaleLowerCase();
                        const suggested = matches.some((o) => o.toLocaleLowerCase().startsWith(typed));
                        if (e.key === "Enter" && typed && !suggested) {
                            e.preventDefault();
                            add(text);
                        } else if (e.key === "Backspace" && !text && latest.current.length) {
                            commit(latest.current.slice(0, -1));
                        }
                    }}
                    onOptionSelect={(_, d) => d.optionValue && add(d.optionValue)}
                >
                    {matches.map((o) => (
                        <Option key={o} value={o}>
                            {o}
                        </Option>
                    ))}
                    {p.allowNew && text.trim() && !inList(text.trim()) && (
                        <Option key="__new" value={text.trim()} text={s("Add_New").replace("{0}", text.trim())}>
                            {s("Add_New").replace("{0}", text.trim())}
                        </Option>
                    )}
                </Combobox>
            )}
            {tags.length > 0 ? (
                <TagGroup
                    className={styles.tags}
                    aria-label={s("Tags_Label")}
                    onDismiss={p.disabled ? undefined : (_e, d) => commit(removeTag(latest.current, String(d.value)))}
                >
                    {tags.map((t) => (
                        <Tag key={t} value={t} size="small" appearance="brand" dismissible={!p.disabled} dismissIcon={{ "aria-label": `${s("Remove")} ${t}` }}>
                            {t}
                        </Tag>
                    ))}
                </TagGroup>
            ) : (
                p.disabled && <Caption1 className={styles.hint}>{s("No_Tags")}</Caption1>
            )}
            {note && <Caption1 className={styles.hint}>{note}</Caption1>}
            {p.max > 0 && !p.disabled && <Caption1 className={styles.hint}>{s("Count").replace("{0}", String(tags.length)).replace("{1}", String(p.max))}</Caption1>}
        </FluentProvider>
    );
};
