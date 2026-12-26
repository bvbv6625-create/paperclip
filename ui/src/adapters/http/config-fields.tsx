import type { AdapterConfigFieldsProps } from "../types";
import {
  Field,
  DraftInput,
  help,
} from "../../components/agent-config-primitives";

const inputClass =
  "w-full rounded-md border border-border px-2.5 py-1.5 bg-transparent outline-none text-sm font-mono placeholder:text-muted-foreground/40";

export function HttpConfigFields({
  isCreate,
  values,
  set,
  config,
  eff,
  mark,
}: AdapterConfigFieldsProps) {
  return (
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
                  JSON.stringify(config.payloadTemplate ?? {}, null, 2),
                )
          }
          onCommit={(v) =>
            isCreate
              ? set!({ payloadTemplateJson: v })
              : (() => {
                  try {
                    const parsed = v.trim() ? JSON.parse(v) : {};
                    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                      throw new Error("Expected a JSON object");
                    }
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
  );
}
