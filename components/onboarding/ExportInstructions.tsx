"use client";

import React, { useState } from "react";
import { Laptop, Smartphone, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

type PlatformTab = "android" | "ios" | "desktop";

const INSTRUCTIONS: Record<
  PlatformTab,
  { title: string; note: string; steps: string[] }
> = {
  android: {
    title: "Android WhatsApp Export",
    note: "Tip: Always choose 'Without Media' so your .txt or .zip file exports in seconds.",
    steps: [
      "Open WhatsApp on your Android phone.",
      "Open the individual or group conversation you want to wrap.",
      "Tap the three-dot menu (⋮) in the top-right corner.",
      "Tap 'More' (on some versions 'Export chat' appears directly).",
      "Select 'Export chat'.",
      "Choose 'Without media' when prompted.",
      "Save the .zip or .txt file to Downloads / Files — or if you installed ChatWrapped to your home screen, share directly to ChatWrapped!",
      "Select that .txt or .zip file right here in ChatWrapped.",
    ],
  },
  ios: {
    title: "iPhone (iOS) WhatsApp Export",
    note: "Works seamlessly with Safari & Chrome on iOS via the Files app.",
    steps: [
      "Open WhatsApp on your iPhone.",
      "Open the individual or group chat.",
      "Tap the contact name or group name at the top.",
      "Scroll down and tap 'Export Chat'.",
      "Choose 'Without Media' for fast, lightweight processing.",
      "Tap 'Save to Files' and store the .zip archive on your iPhone or iCloud Drive.",
      "Return to ChatWrapped and choose the saved .zip or extracted .txt file.",
    ],
  },
  desktop: {
    title: "Desktop & WhatsApp Web Users",
    note: "WhatsApp Web / Desktop support varies by version — exporting from your phone and transferring works on every device.",
    steps: [
      "If your WhatsApp Web or Desktop client includes an Export Chat option, save the .txt file to your computer.",
      "Otherwise, export the chat from WhatsApp on your Android or iPhone using 'Without Media'.",
      "Transfer the exported .txt or .zip file to your computer (AirDrop, USB, email to yourself, or Drive).",
      "Drag and drop the .txt or .zip file directly into ChatWrapped above.",
    ],
  },
};

export function ExportInstructions({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<PlatformTab>("android");

  const current = INSTRUCTIONS[tab];

  return (
    <section
      id="how-to-export"
      className="border-2 border-[#18181a] bg-[#f7f5f0] rounded-2xl overflow-hidden shadow-[6px_6px_0_#18181a]"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-black/[0.03] transition cursor-pointer"
        aria-expanded={open}
      >
        <div>
          <span className="inline-block text-[11px] font-mono font-bold uppercase px-2 py-0.5 bg-[#53c619] text-[#18181a] border border-[#18181a]">
            STEP-BY-STEP GUIDE
          </span>
          <h3 className="text-base sm:text-lg font-bold text-[#18181a] mt-1.5">
            How to export your WhatsApp chat (Android, iPhone &amp; Desktop)
          </h3>
        </div>
        <span className="w-9 h-9 rounded-full bg-[#18181a] text-[#53c619] flex items-center justify-center shrink-0">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-5 pb-6 pt-3 border-t-2 border-[#18181a]/15 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "android", label: "Android", icon: Smartphone },
                { id: "ios", label: "iPhone (iOS)", icon: Smartphone },
                { id: "desktop", label: "Desktop / Web", icon: Laptop },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cn(
                  "px-4 py-2 rounded-full text-xs font-mono font-bold uppercase flex items-center gap-1.5 border-2 transition cursor-pointer",
                  tab === id
                    ? "bg-[#53c619] text-[#18181a] border-[#18181a]"
                    : "bg-white text-[#18181a]/75 border-[#18181a]/25 hover:border-[#18181a]"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-xl bg-[#18181a] text-white border border-[#18181a] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="font-bold text-white">{current.title}</h4>
              <span className="text-[11px] font-mono text-[#53c619]">
                {current.note}
              </span>
            </div>
            <ol className="space-y-2">
              {current.steps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 text-sm text-white/85"
                >
                  <span className="w-6 h-6 rounded-full bg-[#53c619] text-[#18181a] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
