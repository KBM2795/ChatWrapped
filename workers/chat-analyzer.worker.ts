/// <reference lib="webworker" />

import { parseWhatsAppChat } from "@/lib/parser/chat-parser";
import { extractChatTextFromBuffer } from "@/lib/parser/zip-extractor";
import { computeWrappedResult } from "@/lib/wrapped-engine";
import type { DateOrder, ParsedChatResult, WrappedConfig, WrappedResult } from "@/types/chat";

export type WorkerRequest =
  | {
      type: "PARSE_BUFFER";
      requestId: string;
      buffer: ArrayBuffer;
      fileName: string;
      preferredZipEntry?: string;
      dateOrder?: DateOrder;
    }
  | {
      type: "PARSE_TEXT";
      requestId: string;
      text: string;
      dateOrder?: DateOrder;
    }
  | {
      type: "COMPUTE_WRAPPED";
      requestId: string;
      messages: ParsedChatResult["messages"];
      config: WrappedConfig;
    };

export type WorkerResponse =
  | { type: "PROGRESS"; requestId: string; percent: number; stage: string }
  | { type: "PARSED"; requestId: string; result: ParsedChatResult }
  | { type: "WRAPPED"; requestId: string; result: WrappedResult }
  | { type: "ERROR"; requestId: string; message: string; code?: string };

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;

  try {
    if (req.type === "PARSE_BUFFER") {
      ctx.postMessage({
        type: "PROGRESS",
        requestId: req.requestId,
        percent: 10,
        stage: "Reading file locally in browser memory…",
      } satisfies WorkerResponse);

      const extracted = await extractChatTextFromBuffer(
        req.buffer,
        req.fileName,
        req.preferredZipEntry
      );

      ctx.postMessage({
        type: "PROGRESS",
        requestId: req.requestId,
        percent: 25,
        stage: "Detecting WhatsApp timestamps and messages…",
      } satisfies WorkerResponse);

      const parsed = parseWhatsAppChat(extracted.text, {
        dateOrder: req.dateOrder ?? "auto",
        onProgress: (p) => {
          ctx.postMessage({
            type: "PROGRESS",
            requestId: req.requestId,
            percent: 25 + Math.round(p * 0.7),
            stage: "Organizing timeline and participants…",
          } satisfies WorkerResponse);
        },
      });

      parsed.zipInfo = {
        selectedFileName: extracted.selectedFileName,
        allTextFiles: extracted.allTextFiles,
      };

      ctx.postMessage({
        type: "PROGRESS",
        requestId: req.requestId,
        percent: 100,
        stage: "Ready",
      } satisfies WorkerResponse);

      ctx.postMessage({
        type: "PARSED",
        requestId: req.requestId,
        result: parsed,
      } satisfies WorkerResponse);
      return;
    }

    if (req.type === "PARSE_TEXT") {
      ctx.postMessage({
        type: "PROGRESS",
        requestId: req.requestId,
        percent: 20,
        stage: "Parsing chat messages…",
      } satisfies WorkerResponse);

      const parsed = parseWhatsAppChat(req.text, {
        dateOrder: req.dateOrder ?? "auto",
        onProgress: (p) => {
          ctx.postMessage({
            type: "PROGRESS",
            requestId: req.requestId,
            percent: 20 + Math.round(p * 0.75),
            stage: "Organizing timeline and participants…",
          } satisfies WorkerResponse);
        },
      });

      ctx.postMessage({
        type: "PARSED",
        requestId: req.requestId,
        result: parsed,
      } satisfies WorkerResponse);
      return;
    }

    if (req.type === "COMPUTE_WRAPPED") {
      ctx.postMessage({
        type: "PROGRESS",
        requestId: req.requestId,
        percent: 50,
        stage: "Calculating streaks, replies, and awards…",
      } satisfies WorkerResponse);

      const wrapped = computeWrappedResult(req.messages, req.config);

      ctx.postMessage({
        type: "PROGRESS",
        requestId: req.requestId,
        percent: 100,
        stage: "Wrapped story ready",
      } satisfies WorkerResponse);

      ctx.postMessage({
        type: "WRAPPED",
        requestId: req.requestId,
        result: wrapped,
      } satisfies WorkerResponse);
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Something went wrong while reading this chat file.";
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code: unknown }).code)
        : undefined;

    ctx.postMessage({
      type: "ERROR",
      requestId: req.requestId,
      message,
      code,
    } satisfies WorkerResponse);
  }
};
