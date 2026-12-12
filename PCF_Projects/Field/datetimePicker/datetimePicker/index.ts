import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { DateTimeView } from "./DateTimeView";
import { Day, modeFor, offsetText, valueOf, wallAt } from "./dates";

type Ctx = ComponentFramework.Context<IInputs>;

export class datetimePicker implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;
    private value: Date | null = null;

    public init(context: Ctx, notifyOutputChanged: () => void): void {
        this.notifyOutputChanged = notifyOutputChanged;
    }

    public updateView(context: Ctx): React.ReactElement {
        const p = context.parameters;
        const field = p.datetimeValue;
        const mode = modeFor(field.attributes?.Behavior);
        const offset = (d: Date) => context.userSettings.getTimeZoneOffsetMinutes(d);
        const now = new Date();
        const nowWall = wallAt(now, "zone", offset);
        const today: Day = { y: nowWall.y, m: nowWall.m, d: nowWall.d };
        this.value = field.raw ?? null;

        const fi = context.userSettings.dateFormattingInfo;
        const s = (k: string) => context.resources.getString(k);

        // Say which zone the times are in when Dataverse and this computer disagree; the original showed UTC.
        const userOffset = offset(now);
        const pcOffset = -now.getTimezoneOffset();
        const note = mode === "zone" && userOffset !== pcOffset
            ? s("Zone_Note").replace("{0}", offsetText(userOffset)).replace("{1}", offsetText(pcOffset))
            : undefined;

        return React.createElement(DateTimeView, {
            value: field.raw ? wallAt(field.raw, mode, offset) : undefined,
            today,
            pattern: fi.shortDatePattern || "M/d/yyyy",
            timePattern: fi.shortTimePattern || "h:mm tt",
            names: {
                months: fi.monthNames,
                shortMonths: fi.abbreviatedMonthNames,
                days: fi.dayNames,
                shortestDays: fi.shortestDayNames,
                am: fi.amDesignator,
                pm: fi.pmDesignator,
            },
            step: Number(p.timeStep?.raw ?? 30),
            firstDayOfWeek: typeof fi.firstDayOfWeek === "number" ? fi.firstDayOfWeek : 0,
            showWeeks: p.showWeekNumbers?.raw === "yes",
            disabled: context.mode.isControlDisabled || field.security?.editable === false,
            masked: field.security?.readable === false,
            ariaLabel: field.attributes?.DisplayName || s("Control_Display_Name_Key"),
            note,
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: s,
            onChange: (w) => {
                this.value = w ? valueOf(w, mode, offset) : null;
                this.notifyOutputChanged();
            },
        });
    }

    public getOutputs(): IOutputs {
        // null clears the column; the generated type only says Date | undefined.
        return { datetimeValue: this.value as Date };
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }
}
