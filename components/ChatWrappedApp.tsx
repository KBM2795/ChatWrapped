"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type {
  DateOrder,
  ParsedChatResult,
  WrappedConfig,
  WrappedResult,
  WrappedSlide,
} from "@/types/chat";
import { useChatWorker } from "@/hooks/useChatWorker";
import {
  generateFictionalGroupDemoChat,
  generateFictionalIndividualDemoChat,
} from "@/lib/demo-data";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { LandingSection } from "@/components/landing/LandingSection";
import { FileDropzone } from "@/components/file-picker/FileDropzone";
import { ConfigPanel } from "@/components/onboarding/ConfigPanel";
import { StoryPlayer } from "@/components/stories/StoryPlayer";
import { DetailedDashboard } from "@/components/analytics/DetailedDashboard";
import { ShareCardModal } from "@/components/share-cards/ShareCardModal";

type AppStage = "landing" | "config" | "story" | "dashboard";

function createDefaultConfig(parsed: ParsedChatResult): WrappedConfig {
  const targetYear = 2026;
  const hasTargetYear = parsed.availableYears.includes(targetYear);
  const selectedYear = hasTargetYear
    ? targetYear
    : parsed.availableYears[0] ?? targetYear;

  const selfParticipant =
    parsed.participants.find((p) => p.toLowerCase() === "you") ??
    parsed.participants[0] ??
    null;

  return {
    conversationType: parsed.suggestedType,
    selfParticipant,
    dateScope: "year",
    selectedYear,
    aliases: {},
    hideIdentity: false,
    excludedParticipants: [],
    language: "en",
    replyGapThresholdHours: 6,
    sessionGapThresholdHours: 6,
    dateOrder: "auto",
  };
}

export function ChatWrappedApp() {
  const [stageMode, setStageMode] = useState<AppStage>("landing");
  const [parsed, setParsed] = useState<ParsedChatResult | null>(null);
  const [config, setConfig] = useState<WrappedConfig | null>(null);
  const [wrapped, setWrapped] = useState<WrappedResult | null>(null);
  const [activeShareSlide, setActiveShareSlide] =
    useState<WrappedSlide | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [demoMode, setDemoMode] = useState<"individual" | "group">("individual");
  const [configError, setConfigError] = useState<string | null>(null);

  // Kept only in transient browser memory while configuring; cleared on reset/reload
  const lastFileRef = useRef<File | null>(null);
  const lastDemoTextRef = useRef<string | null>(null);

  const worker = useChatWorker();

  // Release worker cleanly on unmount
  useEffect(() => {
    return () => {
      worker.terminateWorker();
      lastFileRef.current = null;
      lastDemoTextRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectFile = useCallback(
    async (
      file: File,
      preferredZipEntry?: string,
      dateOrder: DateOrder = "auto",
      autoLaunch = false
    ) => {
      setConfigError(null);
      try {
        const buffer = await file.arrayBuffer();
        const result = await worker.parseFileBuffer(
          buffer,
          file.name,
          preferredZipEntry,
          dateOrder
        );

        if (result.quality.parsedMessages === 0) {
          worker.setError(
            "No WhatsApp messages were recognized in this file. Make sure it is an unmodified WhatsApp .txt or .zip export."
          );
          return;
        }

        lastFileRef.current = file;
        lastDemoTextRef.current = null;
        setIsDemo(false);
        setParsed(result);
        const nextConfig =
          config && dateOrder !== "auto"
            ? { ...config, dateOrder }
            : createDefaultConfig(result);
        setConfig(nextConfig);
        setWrapped(null);

        if (autoLaunch) {
          const wrappedRes = await worker.computeWrapped(
            result.messages,
            nextConfig
          );
          if (wrappedRes.analytics.totalMessages > 0) {
            lastFileRef.current = null;
            setWrapped(wrappedRes);
            setStageMode("story");
            return;
          }
        }

        setStageMode("config");
      } catch {
        // Error state already populated by worker hook
      }
    },
    [worker, config]
  );

  // Claim a file shared via Android PWA Web Share Target (?share-ready=1) and auto-generate
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.location.search.includes("share-ready=1")) return;

    window.history.replaceState({}, "", "/");
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;
    navigator.serviceWorker.ready
      .then((reg) => {
        const active = reg.active ?? navigator.serviceWorker.controller;
        if (!active || cancelled) return;
        const channel = new MessageChannel();
        channel.port1.onmessage = (e) => {
          if (cancelled) return;
          const file = e.data?.file as File | null | undefined;
          if (file) {
            handleSelectFile(file, undefined, "auto", true);
          }
        };
        active.postMessage({ type: "CLAIM_SHARED_FILE" }, [channel.port2]);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [handleSelectFile]);

  const handleTryDemo = useCallback(
    async (mode: "individual" | "group") => {
      setConfigError(null);
      const text =
        mode === "group"
          ? generateFictionalGroupDemoChat()
          : generateFictionalIndividualDemoChat();

      try {
        const result = await worker.parseRawText(text, "DMY");
        lastFileRef.current = null;
        lastDemoTextRef.current = text;
        setIsDemo(true);
        setDemoMode(mode);
        setParsed(result);
        const cfg = createDefaultConfig(result);
        cfg.conversationType = mode;
        setConfig(cfg);
        // Immediately launch Story Player on Try Demo for instant magic!
        const wrappedRes = await worker.computeWrapped(result.messages, cfg);
        setWrapped(wrappedRes);
        setStageMode("story");
      } catch {
        // Handled by worker error state
      }
    },
    [worker]
  );

  const handleChangeDateOrder = useCallback(
    async (order: DateOrder) => {
      if (lastFileRef.current) {
        await handleSelectFile(
          lastFileRef.current,
          parsed?.zipInfo?.selectedFileName,
          order
        );
      } else if (lastDemoTextRef.current) {
        const result = await worker.parseRawText(lastDemoTextRef.current, order);
        setParsed(result);
        setConfig((prev) => (prev ? { ...prev, dateOrder: order } : prev));
      }
    },
    [handleSelectFile, parsed?.zipInfo?.selectedFileName, worker]
  );

  const handleSelectZipEntry = useCallback(
    async (entryName: string) => {
      if (lastFileRef.current) {
        await handleSelectFile(
          lastFileRef.current,
          entryName,
          config?.dateOrder ?? "auto"
        );
      }
    },
    [handleSelectFile, config?.dateOrder]
  );

  const handleGenerateWrapped = useCallback(async () => {
    if (!parsed || !config) return;
    setConfigError(null);
    try {
      const wrappedRes = await worker.computeWrapped(parsed.messages, config);
      if (wrappedRes.analytics.totalMessages === 0) {
        setConfigError(
          "No messages were found in that selected year or date range. Try choosing 'All Messages' or another year."
        );
        return;
      }
      // Release raw file reference once analytics are calculated
      lastFileRef.current = null;
      setWrapped(wrappedRes);
      setStageMode("story");
    } catch (err) {
      setConfigError(
        err instanceof Error ? err.message : "Could not generate Wrapped."
      );
    }
  }, [parsed, config, worker]);

  const handleReset = useCallback(() => {
    worker.terminateWorker();
    worker.setError(null);
    lastFileRef.current = null;
    lastDemoTextRef.current = null;
    setParsed(null);
    setConfig(null);
    setWrapped(null);
    setActiveShareSlide(null);
    setIsDemo(false);
    setConfigError(null);
    setStageMode("landing");
  }, [worker]);

  const scrollToUpload = () => {
    document
      .getElementById("upload-section")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <SiteHeader />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        {stageMode === "landing" && (
          <>
            <LandingSection
              onStartClick={scrollToUpload}
              onTryDemo={handleTryDemo}
            />
            <FileDropzone
              isBusy={worker.isBusy}
              progress={worker.progress}
              stage={worker.stage}
              error={worker.error}
              onSelectFile={(f) => handleSelectFile(f)}
              onCancel={worker.cancel}
              onTryDemo={handleTryDemo}
            />
          </>
        )}

        {stageMode === "config" && parsed && config && (
          <div className="space-y-4">
            {configError && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-red-600 text-white font-bold text-sm border-2 border-[#18181a]"
              >
                {configError}
              </div>
            )}
            <ConfigPanel
              parsed={parsed}
              config={config}
              isDemo={isDemo}
              demoMode={demoMode}
              onChangeConfig={(updater) =>
                setConfig((prev) => (prev ? updater(prev) : prev))
              }
              onChangeDateOrder={handleChangeDateOrder}
              onSelectZipEntry={handleSelectZipEntry}
              onGenerate={handleGenerateWrapped}
              onReset={handleReset}
            />
          </div>
        )}

        {stageMode === "dashboard" && wrapped && (
          <DetailedDashboard
            wrapped={wrapped}
            onReplayStory={() => setStageMode("story")}
            onBackToConfig={() => setStageMode("config")}
            onShareSlide={(s) => setActiveShareSlide(s)}
            onReset={handleReset}
          />
        )}
      </main>

      {stageMode === "story" && wrapped && (
        <StoryPlayer
          wrapped={wrapped}
          onExit={() => setStageMode(parsed ? "config" : "landing")}
          onOpenDashboard={() => setStageMode("dashboard")}
          onShareSlide={(s) => setActiveShareSlide(s)}
        />
      )}

      {activeShareSlide && wrapped && (
        <ShareCardModal
          slide={activeShareSlide}
          wrapped={wrapped}
          onClose={() => setActiveShareSlide(null)}
        />
      )}

      <SiteFooter />
    </>
  );
}
