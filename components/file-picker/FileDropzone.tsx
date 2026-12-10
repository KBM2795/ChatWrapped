"use client";

import React, { useRef, useState } from "react";
import { Upload, FileText, Lock, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  isBusy: boolean;
  progress: number;
  stage: string;
  error: string | null;
  onSelectFile: (file: File) => void;
  onCancel: () => void;
  onTryDemo: (mode: "individual" | "group") => void;
}

export function FileDropzone({
  isBusy,
  progress,
  stage,
  error,
  onSelectFile,
  onCancel,
  onTryDemo,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onSelectFile(files[0]);
  };

  return (
    <section
      id="upload-section"
      className="rounded-3xl border-2 border-[#18181a] bg-[#18181a] text-white p-5 sm:p-10 space-y-6 shadow-[8px_8px_0_rgba(11,11,12,0.2)] sm:shadow-[10px_10px_0_rgba(11,11,12,0.2)] bg-editorial-grain"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-block text-xs font-mono font-bold uppercase px-2 py-0.5 bg-[#53c619] text-[#18181a]">
            LOCAL FILE ANALYZER
          </span>
          <h2
            className="text-2xl sm:text-3xl font-black uppercase text-white mt-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Select your WhatsApp export
          </h2>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-white/80 bg-black/60 border border-white/20 px-3 py-1.5 rounded-full">
          <Lock className="w-3.5 h-3.5 text-[#53c619]" />
          <span>Supports .txt and .zip (without media recommended)</span>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all",
          isDragging
            ? "border-[#53c619] bg-[#53c619]/10"
            : "border-white/25 bg-black/50 hover:border-[#53c619]/70"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.zip,text/plain,application/zip,application/x-zip-compressed"
          className="sr-only"
          aria-label="Choose WhatsApp chat export file"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {!isBusy ? (
          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#53c619] text-[#18181a] flex items-center justify-center shadow-lg">
              <Upload className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-bold text-white">
                Drop your WhatsApp .txt or .zip file here
              </p>
              <p className="text-sm text-white/65">
                Or tap below to pick from your phone Files / Downloads. Media inside ZIP files is automatically skipped.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                variant="acid"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => inputRef.current?.click()}
              >
                <FileText className="w-4 h-4" />
                Choose Chat File
              </Button>
              <Button
                type="button"
                variant="outline"
                size="md"
                className="w-full sm:w-auto"
                onClick={() => onTryDemo("individual")}
              >
                Load Demo Chat
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-md mx-auto space-y-4 py-4">
            <div className="text-xs font-mono uppercase text-[#53c619]">
              ANALYZING LOCALLY IN BROWSER WORKER
            </div>
            <div className="text-base font-bold text-white">{stage || "Processing…"}</div>
            <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden border border-white/15">
              <div
                className="h-full bg-[#53c619] transition-all duration-200"
                style={{ width: `${Math.max(8, progress)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-white/60">
              <span>{progress}% complete</span>
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-400/50 bg-red-500/15 text-red-200 flex items-start gap-3 text-sm"
        >
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Could not load this export</div>
            <div className="text-red-200/85 mt-0.5">{error}</div>
          </div>
        </div>
      )}
    </section>
  );
}
