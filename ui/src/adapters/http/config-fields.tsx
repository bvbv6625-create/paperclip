import { uiStyle } from "@/lib/ui-refresh";
import { configFieldsForSection } from "../config-sections";
import type { AdapterConfigFieldsProps } from "../types";
import {
  Field,
  DraftInput,
  help,
} from "../../components/agent-config-primitives";

const inputClass =
  `w-full rounded-md border ${uiStyle("border-border px-2.5 py-1.5 bg-transparent outline-none text-sm font-mono placeholder:text-muted-foreground/40", "field-outline px-2.5 py-1.5 bg-transparent text-sm font-mono")}`;

export function HttpConfigFields({
  section,
  isCreate,
  values,
  set,
  config,
  eff,
  mark,
}: AdapterConfigFieldsProps) {
  return configFieldsForSection(section, (
    <>
      <Field label="Webhook URL" hint={help.webhookUrl}>
        <DraftInput
          value={
            isCreate
              ? values!.url
              : eff("adapterConfig", "url", String(config.url ?? ""))
          }
          onCommit={(v) =>
            isCreate
              ? set!({ url: v })
              : mark("adapterConfig", "url", v || undefined)
          }
          immediate
          className={inputClass}
          placeholder="https://your-service.example/api"
        />
      </Field>

      <Field
        label="Payload template (JSON)"
        hint="Optional JSON fields added to every request. Agent ID, run ID and task context are added automatically."
      >
        <DraftInput
          value={
            isCreate
              ? values!.payloadTemplateJson ?? ""
              : eff(
                  "adapterConfig",
                  "payloadTemplate",
                  config.payloadTemplate
                    ? JSON.stringify(config.payloadTemplate, null, 2)
                    : "",
                )
          }
          onCommit={(v) =>
            isCreate
              ? set!({ payloadTemplateJson: v })
              : (() => {
                  try {
                    const parsed = v.trim() ? JSON.parse(v) : undefined;
                    mark("adapterConfig", "payloadTemplate", parsed);
                  } catch (error) {
                    throw new Error(
                      error instanceof Error ? error.message : "Invalid JSON",
                    );
                  }
                })()
          }
          immediate
          className={inputClass}
          placeholder='{"taskType":"assistant"}'
        />
      </Field>
    </>
  ));
}
