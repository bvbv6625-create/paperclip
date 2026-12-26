import type {
  AdapterExecutionContext,
  AdapterExecutionResult,
} from "../types.js";
import {
  asString,
  asNumber,
  parseObject,
} from "../utils.js";
import { guardedHttpAdapterFetch } from "./remote-fetch.js";

export async function execute(
  ctx: AdapterExecutionContext,
): Promise<AdapterExecutionResult> {
  const { config, runId, agent, context, onLog } = ctx;

  const url = asString(config.url, "");
  if (!url) {
    throw new Error("HTTP adapter missing url");
  }

  const method = asString(config.method, "POST").toUpperCase();
  const timeoutMs = asNumber(config.timeoutMs, 120000);

  // Prevent caller-supplied run-id headers.
  const headers = Object.fromEntries(
    Object.entries(
      parseObject(config.headers) as Record<string, string>,
    ).filter(([name]) => name.toLowerCase() !== "x-paperclip-run-id"),
  );

  const payloadTemplate = parseObject(config.payloadTemplate);

  const body = {
    ...payloadTemplate,
    agentId: agent.id,
    runId,
    context,
    connectionInstructions: context.connectionInstructions ?? null,
    ...(ctx.runtimeTools
      ? { paperclipRuntimeTools: ctx.runtimeTools }
      : {}),
  };

  const controller = new AbortController();
  const timer =
    timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    await onLog("stdout", `HTTP ${method} ${url}\n`);

    // Notify Paperclip before waiting for the remote endpoint.
    ctx.onDispatch?.();

    const res = await guardedHttpAdapterFetch(url, {
      method,
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/plain, */*",
        ...headers,
        "x-paperclip-run-id": runId,
      },
      body: JSON.stringify(body),
      ...(timer ? { signal: controller.signal } : {}),
    });

    const rawResponse = await res.text();
    const responseText = rawResponse.slice(0, 1024 * 1024);

    let responseBody: unknown = responseText;

    if (responseText.trim()) {
      try {
        responseBody = JSON.parse(responseText);
      } catch {
        responseBody = responseText;
      }
    } else {
      responseBody = null;
    }

    if (!res.ok) {
      const errorText =
        typeof responseBody === "string"
          ? responseBody.slice(0, 500)
          : JSON.stringify(responseBody).slice(0, 500);

      await onLog(
        "stderr",
        `HTTP ${res.status} ${res.statusText}: ${errorText}\n`,
      );

      throw new Error(
        `HTTP invoke failed with status ${res.status}: ${errorText}`,
      );
    }

    const output =
      typeof responseBody === "string"
        ? responseBody
        : JSON.stringify(responseBody, null, 2);

    await onLog("stdout", `${output}\n`);

    return {
      exitCode: 0,
      signal: null,
      timedOut: false,
      summary: `HTTP ${method} completed with status ${res.status}`,
      resultJson: {
        httpStatus: res.status,
        contentType: res.headers.get("content-type"),
        response: responseBody,
      },
    };
  } catch (err) {
    if (
      timer &&
      err instanceof Error &&
      (err.name === "AbortError" || controller.signal.aborted)
    ) {
      return {
        exitCode: null,
        signal: null,
        timedOut: true,
        errorMessage: `HTTP ${method} ${url} timed out after ${timeoutMs}ms`,
        errorCode: "timeout",
      };
    }

    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
