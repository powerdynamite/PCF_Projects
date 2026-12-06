import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { Appearance, ColorPicker as ColorPickerView } from "./ColorPicker";
import { parsePalette } from "./color";

export class ColorPicker implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;
    private value: string | null = null;

    public init(context: ComponentFramework.Context<IInputs>, notifyOutputChanged: () => void): void {
        this.notifyOutputChanged = notifyOutputChanged;
    }

    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        const p = context.parameters;
        const field = p.colorValue;
        this.value = field.raw ?? null;

        return React.createElement(ColorPickerView, {
            value: this.value,
            palette: parsePalette(p.palette.raw),
            allowCustom: p.allowCustom.raw !== "no",
            appearance: (p.appearance.raw as Appearance) || "filled-darker",
            disabled: context.mode.isControlDisabled || field.security?.editable === false,
            masked: field.security?.readable === false,
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: (key: string) => context.resources.getString(key),
            onChange: (v: string | null) => {
                this.value = v;
                this.notifyOutputChanged();
            },
        });
    }

    public getOutputs(): IOutputs {
        // null clears the field; the generated type only says string | undefined.
        return { colorValue: this.value as string };
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }
}
