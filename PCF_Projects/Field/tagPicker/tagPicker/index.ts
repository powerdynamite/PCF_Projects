import * as React from "react";
import { webLightTheme } from "@fluentui/react-components";
import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { TagView } from "./TagView";
import { readTags, Separator, splitTags, writeTags } from "./tags";

export class TagPicker implements ComponentFramework.ReactControl<IInputs, IOutputs> {
    private notifyOutputChanged: () => void;
    private value: string | null = null;

    public init(context: ComponentFramework.Context<IInputs>, notifyOutputChanged: () => void): void {
        this.notifyOutputChanged = notifyOutputChanged;
    }

    public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
        const p = context.parameters;
        const field = p.textField;
        this.value = field.raw ?? null;
        const separator: Separator = p.separator?.raw === "comma" ? "comma" : "semicolon";
        const meta = field.attributes as ComponentFramework.PropertyHelper.FieldPropertyMetadata.StringMetadata | undefined;
        const s = (key: string) => context.resources.getString(key);

        return React.createElement(TagView, {
            tags: readTags(this.value),
            options: Array.from(new Set(splitTags(p.suggestions?.raw))),
            separator,
            max: Math.max(0, p.maxTags?.raw ?? 0),
            maxLength: meta?.MaxLength && meta.MaxLength > 0 ? meta.MaxLength : 0,
            allowNew: p.allowNew?.raw !== "no",
            disabled: context.mode.isControlDisabled || field.security?.editable === false,
            masked: field.security?.readable === false,
            placeholder: p.placeholder?.raw?.trim() || s("Placeholder"),
            theme: context.fluentDesignLanguage?.tokenTheme ?? webLightTheme,
            getString: s,
            onChange: (tags: string[]) => {
                this.value = writeTags(tags, separator);
                this.notifyOutputChanged();
            },
        });
    }

    public getOutputs(): IOutputs {
        // null clears the column; the generated type only says string | undefined.
        return { textField: this.value as string };
    }

    public destroy(): void {
        // Nothing to clean up: the platform unmounts the React tree.
    }
}
