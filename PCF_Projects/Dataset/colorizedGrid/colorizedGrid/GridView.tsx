import * as React from "react";
import {
    Button,
    Caption1,
    FluentProvider,
    makeStyles,
    MessageBar,
    MessageBarBody,
    Spinner,
    Table,
    TableBody,
    TableCell,
    TableHeader,
    TableHeaderCell,
    TableRow,
    TableSelectionCell,
    Theme,
    tokens,
} from "@fluentui/react-components";
import { textOn } from "./rules";

export interface GridColumn {
    name: string;
    label: string;
    width: number;
    sort?: "ascending" | "descending";
    sortable: boolean;
}

export interface GridRow {
    id: string;
    cells: Record<string, string>;
    colour?: string;
    label?: string;
}

export interface GridViewProps {
    columns: GridColumn[];
    rows: GridRow[];
    ruleColumn?: string;
    legend: { colour: string; label: string }[];
    target: "cell" | "row";
    selected: string[];
    loading: boolean;
    hasMore: boolean;
    total: number;
    warnings: string[];
    height?: number;
    theme: Theme;
    getString: (key: string) => string;
    onOpen: (id: string) => void;
    onSelect: (ids: string[]) => void;
    onSort: (column: string) => void;
    onLoadMore: () => void;
}

const PALETTE: Record<string, string> = {
    red: "Red",
    green: "Green",
    yellow: "Yellow",
    orange: "DarkOrange",
    blue: "Blue",
    purple: "Purple",
    teal: "Teal",
    pink: "Pink",
};

interface Swatch {
    bg: string; // pill background
    fg: string; // pill text
    border: string; // row stripe and pill border
    tint: string; // light row background
}

/** Colours for a rule colour, from the theme's palette (so they follow light/dark themes), or from #rrggbb. */
function swatch(colour: string): Swatch {
    if (colour.startsWith("#")) return { bg: colour, fg: textOn(colour), border: colour, tint: `${colour}1f` };
    const t = tokens as unknown as Record<string, string>;
    const name = PALETTE[colour];
    if (!name) {
        return { bg: tokens.colorNeutralBackground5, fg: tokens.colorNeutralForeground2, border: tokens.colorNeutralStroke1, tint: tokens.colorNeutralBackground3 };
    }
    return {
        bg: t[`colorPalette${name}Background2`],
        fg: t[`colorPalette${name}Foreground2`],
        border: t[`colorPalette${name}BorderActive`],
        tint: t[`colorPalette${name}Background1`],
    };
}

const useStyles = makeStyles({
    root: { width: "100%", display: "flex", flexDirection: "column", rowGap: tokens.spacingVerticalS, backgroundColor: "transparent" },
    legend: { display: "flex", flexWrap: "wrap", columnGap: tokens.spacingHorizontalL, rowGap: tokens.spacingVerticalXS, alignItems: "center" },
    legendItem: { display: "inline-flex", alignItems: "center", columnGap: tokens.spacingHorizontalXS },
    dot: { width: "12px", height: "12px", borderRadius: tokens.borderRadiusCircular, flexShrink: 0, boxSizing: "border-box" },
    scroll: { overflow: "auto" },
    row: { cursor: "pointer" },
    pill: {
        display: "inline-block",
        padding: `0 ${tokens.spacingHorizontalS}`,
        borderRadius: tokens.borderRadiusMedium,
        fontWeight: tokens.fontWeightSemibold,
        lineHeight: "20px",
        maxWidth: "100%",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        verticalAlign: "middle",
    },
    cellText: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
    footer: { display: "flex", alignItems: "center", columnGap: tokens.spacingHorizontalM, color: tokens.colorNeutralForeground3 },
});

export const GridView: React.FC<GridViewProps> = (p) => {
    const styles = useStyles();
    const s = p.getString;
    const selected = new Set(p.selected);
    const allSelected = p.rows.length > 0 && p.rows.every((r) => selected.has(r.id));
    const someSelected = p.rows.some((r) => selected.has(r.id));

    const toggle = (id: string) => p.onSelect(selected.has(id) ? p.selected.filter((x) => x !== id) : [...p.selected, id]);

    const cell = (r: GridRow, c: GridColumn) => {
        const text = r.cells[c.name];
        if (c.name !== p.ruleColumn || !r.colour) return <span className={styles.cellText}>{text}</span>;
        const sw = swatch(r.colour);
        // The value is always shown as text, and the rule's label is read out and shown on hover,
        // so the colour is never the only way to tell rows apart.
        const showLabel = !!r.label && r.label !== text;
        return (
            <span
                className={styles.pill}
                style={{ backgroundColor: sw.bg, color: sw.fg, border: `1px solid ${sw.border}` }}
                title={r.label}
                aria-label={showLabel ? `${text || s("Empty")} (${r.label})` : undefined}
            >
                {text || r.label}
            </span>
        );
    };

    return (
        <FluentProvider theme={p.theme} className={styles.root}>
            {p.warnings.map((w) => (
                <MessageBar key={w} intent="warning">
                    <MessageBarBody>{w}</MessageBarBody>
                </MessageBar>
            ))}
            {p.legend.length > 0 && (
                <div className={styles.legend} aria-label={s("Legend")}>
                    {p.legend.map((l) => {
                        const sw = swatch(l.colour);
                        return (
                            <span key={l.label + l.colour} className={styles.legendItem}>
                                <span className={styles.dot} style={{ backgroundColor: sw.bg, border: `1px solid ${sw.border}` }} />
                                <Caption1>{l.label}</Caption1>
                            </span>
                        );
                    })}
                </div>
            )}
            {p.loading ? (
                <Spinner size="tiny" label={s("Loading")} labelPosition="after" />
            ) : (
                <div className={styles.scroll} style={{ maxHeight: p.height ? Math.max(p.height - 80, 200) : 520 }}>
                    <Table size="small" aria-label={s("Grid_Name")} sortable>
                        <TableHeader>
                            <TableRow>
                                <TableSelectionCell
                                    checked={allSelected ? true : someSelected ? "mixed" : false}
                                    onClick={() => p.onSelect(allSelected ? [] : p.rows.map((r) => r.id))}
                                    checkboxIndicator={{ "aria-label": s("Select_All") }}
                                />
                                {p.columns.map((c) => (
                                    <TableHeaderCell
                                        key={c.name}
                                        sortDirection={c.sort}
                                        onClick={c.sortable ? () => p.onSort(c.name) : undefined}
                                    >
                                        {c.label}
                                    </TableHeaderCell>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {p.rows.map((r) => {
                                const sw = p.target === "row" && r.colour ? swatch(r.colour) : undefined;
                                return (
                                    <TableRow
                                        key={r.id}
                                        className={styles.row}
                                        aria-selected={selected.has(r.id)}
                                        style={sw ? { backgroundColor: sw.tint, boxShadow: `inset 4px 0 0 ${sw.border}` } : undefined}
                                        tabIndex={0}
                                        onClick={() => p.onOpen(r.id)}
                                        onKeyDown={(e: React.KeyboardEvent) => {
                                            if (e.key === "Enter") p.onOpen(r.id);
                                            if (e.key === " ") {
                                                e.preventDefault();
                                                toggle(r.id);
                                            }
                                        }}
                                    >
                                        <TableSelectionCell
                                            checked={selected.has(r.id)}
                                            onClick={(e: React.MouseEvent) => {
                                                e.stopPropagation();
                                                toggle(r.id);
                                            }}
                                            checkboxIndicator={{ "aria-label": s("Select_Row") }}
                                        />
                                        {p.columns.map((c) => (
                                            <TableCell key={c.name}>{cell(r, c)}</TableCell>
                                        ))}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                    {!p.rows.length && <Caption1>{s("No_Records")}</Caption1>}
                </div>
            )}
            {!p.loading && (
                <div className={styles.footer}>
                    <Caption1>
                        {p.total > p.rows.length
                            ? s("Count_Of").replace("{0}", String(p.rows.length)).replace("{1}", String(p.total))
                            : s("Count").replace("{0}", String(p.rows.length))}
                        {p.selected.length > 0 && ` · ${s("Selected").replace("{0}", String(p.selected.length))}`}
                    </Caption1>
                    {p.hasMore && (
                        <Button size="small" appearance="subtle" onClick={p.onLoadMore}>
                            {s("Load_More")}
                        </Button>
                    )}
                </div>
            )}
        </FluentProvider>
    );
};
