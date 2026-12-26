import type { CreateConfigValues } from "../../components/AgentConfigForm";

export function buildHttpConfig(v: CreateConfigValues): Record<string, unknown> {
  const ac: Record<string, unknown> = {};

  if (v.url?.trim()) {
    ac.url = v.url.trim();
  }

  ac.method = "POST";
  ac.timeoutMs = 120000;

  if (v.payloadTemplateJson?.trim()) {
    let parsed: unknown;

    try {
      parsed = JSON.parse(v.payloadTemplateJson);
    } catch {
      throw new Error("HTTP payload template contains invalid JSON");
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("HTTP payload template must be a JSON object");
    }

    ac.payloadTemplate = parsed;
  }

  return ac;
}
