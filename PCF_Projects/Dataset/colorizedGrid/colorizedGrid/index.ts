import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { GridView, GridColumn, GridRow } from "./GridView";
import { firstMatch, parseRules } from "./rules";

type Ctx = ComponentFramework.Context<IInputs>;
type DataSet = ComponentFramework.PropertyTypes.DataSet;

const PAGE_SIZE = 50;

export class ColorizedGrid implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private context: Ctx;

    public init(context: Ctx): void {
        this.context = context;
        const grid = context.parameters.records;
        if (grid.paging?.pageSize !== PAGE_SIZE) grid.paging?.setPageSize?.(PAGE_SIZE);
    }

    public updateView(context: Ctx): React.ReactElement {
        this.context = context;
        const p = context.parameters;
        const grid = p.records;
        const s = (k: string) => context.resources.getString(k);

        const viewColumns = (grid.columns ?? []).filter((c) => c.order >= 0).sort((a, b) => a.order - b.order);
        const wanted = (p.colorColumn?.raw ?? "").trim().toLowerCase();
        const ruleColumn = wanted ? viewColumns.find((c) => c.name.toLowerCase() === wanted) : viewColumns[0];
        const { rules, bad } = parseRules(p.colorRules.raw);

        const sort = grid.sorting?.[0];
        const columns: GridColumn[] = viewColumns.map((c) => ({
            name: c.name,
            label: c.displayName,
            width: c.visualSizeFactor,
            sort: sort?.name === c.name ? (sort.sortDirection === 1 ? "descending" : "ascending") : undefined,
            sortable: !c.name.includes("."),
        }));

        const today = new Date();
        const rows: GridRow[] = grid.loading
            ? []
            : grid.sortedRecordIds.map((id) => {
                  const r = grid.records[id];
                  const cells: Record<string, string> = {};
                  for (const c of viewColumns) cells[c.name] = r.getFormattedValue(c.name) ?? "";
                  const rule = ruleColumn ? firstMatch(rules, r.getValue(ruleColumn.name), cells[ruleColumn.name], today) : undefined;
                  return { id, cells, colour: rule?.colour, label: rule?.label };
              });

        const warnings: string[] = [];
        if (wanted && !ruleColumn && viewColumns.length) warnings.push(s("Column_Missing").replace("{0}", wanted));
        if (bad.length) warnings.push(s("Bad_Rules").replace("{0}", bad.join("; ")));

        return React.createElement(GridView, {
            columns,
            rows,
            ruleColumn: ruleColumn?.name,
            legend: p.showLegend?.raw !== "no" ? rules.map((r) => ({ colour: r.colour, label: r.label })) : [],
            target: p.colorTarget?.raw === "row" ? "row" : "cell",
            selected: grid.getSelectedRecordIds(),
            loading: grid.loading,
            hasMore: !!grid.paging?.hasNextPage,
            total: grid.paging?.totalResultCount ?? -1,
            warnings,
            height: context.mode.allocatedHeight > 0 ? context.mode.allocatedHeight : undefined,
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: s,
            onOpen: (id) => this.open(grid, id),
            onSelect: (ids) => {
                grid.setSelectedRecordIds(ids);
                this.render();
            },
            onSort: (name) => this.sort(grid, name),
            onLoadMore: () => grid.paging.loadNextPage(),
        });
    }

    public getOutputs(): IOutputs {
        return {};
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }

    private render(): void {
        this.context.factory.requestRender();
    }

    private open(grid: DataSet, id: string): void {
        const r = grid.records[id];
        if (r) grid.openDatasetItem(r.getNamedReference());
    }

    /** Click a header: ascending, click again: descending. */
    private sort(grid: DataSet, name: string): void {
        const current = grid.sorting?.[0];
        const dir = current?.name === name && current.sortDirection === 0 ? 1 : 0;
        while (grid.sorting.length) grid.sorting.pop();
        grid.sorting.push({ name, sortDirection: dir });
        grid.paging.reset();
        grid.refresh();
    }
}
