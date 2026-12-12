import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { PickerView } from "./PickerView";
import { bound, cmp, Day, modeFor, valueOf, wallAt } from "./dates";

type Ctx = ComponentFramework.Context<IInputs>;

export class boundedDatePicker implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;
    private value: Date | null = null;

    public init(context: Ctx, notifyOutputChanged: () => void): void {
        this.notifyOutputChanged = notifyOutputChanged;
    }

    public updateView(context: Ctx): React.ReactElement {
        const p = context.parameters;
        const field = p.date;
        const mode = modeFor(field.attributes?.Behavior);
        const offset = (d: Date) => context.userSettings.getTimeZoneOffsetMinutes(d);
        const read = (v: Date): Day => {
            const w = wallAt(v, mode, offset);
            return { y: w.y, m: w.m, d: w.d };
        };
        const nowWall = wallAt(new Date(), "zone", offset);
        const today: Day = { y: nowWall.y, m: nowWall.m, d: nowWall.d };
        this.value = field.raw ?? null;

        // Earliest: the original's minDate (when restrictMinimunDate is Yes) and the new minDays; the later one wins.
        const mins = [p.restrictMinimunDate.raw === "true" ? bound(p.minDate.raw, today, read) : undefined, bound(p.minDays?.raw, today, read)];
        const maxs = [p.restrictMaximunDate.raw === "true" ? bound(p.maxDate.raw, today, read) : undefined, bound(p.maxDays?.raw, today, read)];
        const min = mins.filter((d): d is Day => !!d).sort(cmp).pop();
        const max = maxs.filter((d): d is Day => !!d).sort(cmp)[0];

        const fi = context.userSettings.dateFormattingInfo;
        const s = (k: string) => context.resources.getString(k);

        return React.createElement(PickerView, {
            value: field.raw ? read(field.raw) : undefined,
            today,
            min,
            max,
            pattern: fi.shortDatePattern || "M/d/yyyy",
            names: {
                months: fi.monthNames,
                shortMonths: fi.abbreviatedMonthNames,
                days: fi.dayNames,
                shortestDays: fi.shortestDayNames,
            },
            firstDayOfWeek: typeof fi.firstDayOfWeek === "number" ? fi.firstDayOfWeek : 0,
            showWeeks: p.showWeekNumbers.raw === "true",
            disabled: context.mode.isControlDisabled || field.security?.editable === false,
            masked: field.security?.readable === false,
            ariaLabel: field.attributes?.DisplayName || s("Control_Name"),
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: s,
            onChange: (d) => {
                this.value = d ? valueOf({ ...d, h: 0, min: 0 }, mode, offset) : null;
                this.notifyOutputChanged();
            },
        });
    }

    public getOutputs(): IOutputs {
        // null clears the column; the generated type only says Date | undefined.
        return { date: this.value as Date };
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }
}
