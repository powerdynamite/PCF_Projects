import * as React from "react";
import { Field, FluentProvider, Theme } from "@fluentui/react-components";
import { DateField, DateFieldProps, rangeHint } from "./DateField";
import { blocked, cmp, Day, format } from "./dates";

export interface PickerViewProps extends Omit<DateFieldProps, "onProblem"> {
    theme: Theme;
}

export const PickerView: React.FC<PickerViewProps> = (p) => {
    const [problem, setProblem] = React.useState<string>();
    const s = p.getString;
    const show = (d: Day) => format(d, p.pattern, p.names);

    let warning: string | undefined;
    if (p.min && p.max && cmp(p.min, p.max) > 0) {
        warning = s("Swapped").replace("{0}", show(p.min)).replace("{1}", show(p.max));
    } else if (p.value && !p.disabled && blocked(p.value, p.min, p.max)) {
        warning = s("Outside");
    }
    const hint = p.disabled || p.masked ? undefined : rangeHint(p.min, p.max, show, s);

    return (
        <FluentProvider theme={p.theme} style={{ width: "100%", background: "transparent" }}>
            <Field
                hint={hint}
                validationState={problem ? "error" : warning ? "warning" : "none"}
                validationMessage={problem ?? warning}
            >
                <DateField {...p} onProblem={setProblem} />
            </Field>
        </FluentProvider>
    );
};
