"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseWhatsAppChat } from "@/lib/parser/chat-parser";
import { extractChatTextFromBuffer } from "@/lib/parser/zip-extractor";
import { computeWrappedResult } from "@/lib/wrapped-engine";
import type {
  DateOrder,
  ParsedChatResult,
  WrappedConfig,
  WrappedResult,
} from "@/types/chat";
import type { WorkerRequest, WorkerResponse } from "@/workers/chat-analyzer.worker";

export function useChatWorker() {
  const workerRef = useRef<Worker | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  const ensureWorker = useCallback((): Worker => {
    if (!workerRef.current) {
      workerRef.current = new Worker(
        new URL("../workers/chat-analyzer.worker.ts", import.meta.url),
        { type: "module" }
      );
    }
    return workerRef.current;
  }, []);

  // Pre-warm the worker script while online so offline analysis works immediately
  useEffect(() => {
    try {
      ensureWorker();
    } catch {
      // Fallback handles environments without Worker support
    }
  }, [ensureWorker]);

  const runWorkerTask = useCallback(
    <T extends ParsedChatResult | WrappedResult>(
      buildRequest: (requestId: string) => WorkerRequest,
      expectedType: "PARSED" | "WRAPPED",
      fallback: () => Promise<T>
    ): Promise<T> => {
      return new Promise((resolve, reject) => {
        setIsBusy(true);
        setError(null);
        setProgress(10);
        const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        let worker: Worker;
        try {
          worker = ensureWorker();
        } catch {
          fallback()
            .then((res) => {
              setIsBusy(false);
              resolve(res);
            })
            .catch((err) => {
              setIsBusy(false);
              const msg = err instanceof Error ? err.message : "Processing failed.";
              setError(msg);
              reject(err);
            });
          return;
        }

        const handleMessage = (event: MessageEvent<WorkerResponse>) => {
          const msg = event.data;
          if (!msg || msg.requestId !== requestId) return;

          if (msg.type === "PROGRESS") {
            setProgress(msg.percent);
            setStage(msg.stage);
            return;
          }

          if (msg.type === expectedType) {
            cleanup();
            setIsBusy(false);
            resolve(msg.result as T);
            return;
          }

          if (msg.type === "ERROR") {
            cleanup();
            setIsBusy(false);
            setError(msg.message);
            reject(new Error(msg.message));
          }
        };

        const handleError = () => {
          cleanup();
          terminateWorker();
          // Fallback to main-thread processing (e.g. if worker chunk wasn't cached offline)
          fallback()
            .then((res) => {
              setIsBusy(false);
              setProgress(100);
              resolve(res);
            })
            .catch((err) => {
              setIsBusy(false);
              const msg =
                err instanceof Error
                  ? err.message
                  : "Could not process this file in your browser.";
              setError(msg);
              reject(new Error(msg));
            });
        };

        const cleanup = () => {
          worker.removeEventListener("message", handleMessage);
          worker.removeEventListener("error", handleError);
        };

        worker.addEventListener("message", handleMessage);
        worker.addEventListener("error", handleError);

        const req = buildRequest(requestId);
        worker.postMessage(req);
      });
    },
    [ensureWorker, terminateWorker]
  );

  const parseFileBuffer = useCallback(
    (
      buffer: ArrayBuffer,
      fileName: string,
      preferredZipEntry?: string,
      dateOrder: DateOrder = "auto"
    ) => {
      return runWorkerTask<ParsedChatResult>(
        (requestId) => ({
          type: "PARSE_BUFFER",
          requestId,
          buffer,
          fileName,
          preferredZipEntry,
          dateOrder,
        }),
        "PARSED",
        async () => {
          setStage("Reading file locally in browser memory…");
          const extracted = await extractChatTextFromBuffer(
            buffer,
            fileName,
            preferredZipEntry
          );
          const parsed = parseWhatsAppChat(extracted.text, {
            dateOrder,
            onProgress: (p) => setProgress(25 + Math.round(p * 0.7)),
          });
          parsed.zipInfo = {
            selectedFileName: extracted.selectedFileName,
            allTextFiles: extracted.allTextFiles,
          };
          return parsed;
        }
      );
    },
    [runWorkerTask]
  );

  const parseRawText = useCallback(
    (text: string, dateOrder: DateOrder = "auto") => {
      return runWorkerTask<ParsedChatResult>(
        (requestId) => ({
          type: "PARSE_TEXT",
          requestId,
          text,
          dateOrder,
        }),
        "PARSED",
        async () => parseWhatsAppChat(text, { dateOrder })
      );
    },
    [runWorkerTask]
  );

  const computeWrapped = useCallback(
    (messages: ParsedChatResult["messages"], config: WrappedConfig) => {
      return runWorkerTask<WrappedResult>(
        (requestId) => ({
          type: "COMPUTE_WRAPPED",
          requestId,
          messages,
          config,
        }),
        "WRAPPED",
        async () => computeWrappedResult(messages, config)
      );
    },
    [runWorkerTask]
  );

  const cancel = useCallback(() => {
    terminateWorker();
    setIsBusy(false);
    setProgress(0);
    setStage("");
  }, [terminateWorker]);

  return {
    isBusy,
    progress,
    stage,
    error,
    setError,
    parseFileBuffer,
    parseRawText,
    computeWrapped,
    cancel,
    terminateWorker,
  };
}
