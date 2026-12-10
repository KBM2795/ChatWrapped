"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Lock, Wifi, WifiOff, ExternalLink } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // Never cache next dev chunks in a service worker; clean up any prior dev registration
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) {
          reg.unregister().catch(() => {});
        }
      });
      return;
    }

    if (
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in restricted previews
      });
    }
  }, []);
  return null;
}

export function SiteHeader() {
  const { isOnline, isInAppBrowser } = useOnlineStatus();

  return (
    <>
      <ServiceWorkerRegistrar />
      {isInAppBrowser && (
        <div className="bg-[#53c619] text-[#18181a] border-b-2 border-[#18181a] px-4 py-2 text-xs font-mono font-bold text-center">
          Inside Instagram/in-app browser? If file selection or PNG download is blocked, tap ⋮ and choose &ldquo;Open in Chrome / Safari&rdquo;.
        </div>
      )}
      <header className="sticky top-0 z-40 border-b-2 border-[#18181a]/15 bg-[#efece6]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href="/" className="flex items-center gap-2.5 group min-w-0">
            <img
              src="/icon.jpg"
              alt="ChatWrapped"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover border border-[#0b0b0c] group-hover:scale-105 transition shrink-0"
            />
            <span
              className="font-black text-base sm:text-lg tracking-tight text-[#0b0b0c] truncate"
              style={{ fontFamily: "var(--font-display)" }}
            >
              CHATWRAPPED
            </span>
          </Link>

          <nav className="flex items-center gap-2.5 sm:gap-6 text-xs sm:text-sm font-mono font-bold uppercase shrink-0">
            <Link
              href="/privacy"
              className="text-[#18181a]/80 hover:text-[#18181a] hover:bg-[#53c619] px-2 py-1 rounded transition flex items-center gap-1"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Privacy</span>
            </Link>
            <Link
              href="/about"
              className="text-[#18181a]/80 hover:text-[#18181a] hover:bg-[#53c619] px-2 py-1 rounded transition"
            >
              About
            </Link>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] ${
                isOnline
                  ? "border-[#18181a]/30 text-[#18181a] bg-[#53c619]"
                  : "border-amber-700 text-amber-950 bg-amber-300"
              }`}
              title={
                isOnline
                  ? "Loaded locally — works even if you disconnect"
                  : "Offline mode active — full analysis works locally"
              }
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3" />
                  <span>LOCAL READY</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" />
                  <span>OFFLINE MODE</span>
                </>
              )}
            </span>
          </nav>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-2 border-[#18181a]/15 bg-[#e4e0d8]/80 py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-black text-base text-[#18181a]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              CHATWRAPPED
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 bg-[#53c619] text-[#18181a] border border-[#18181a] font-bold">
              YOUR CHATS. YOUR YEAR. YOUR DEVICE.
            </span>
          </div>
          <p className="text-xs text-[#18181a]/70 max-w-xl leading-relaxed">
            ChatWrapped is an independent, privacy-first web project and is not affiliated with, endorsed by, or connected to WhatsApp, Meta, or Spotify.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono font-bold">
          <Link href="/privacy" className="text-[#18181a]/80 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/about" className="text-[#18181a]/80 hover:underline">
            About
          </Link>
          <a
            href="https://www.instagram.com/koshik.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#18181a] text-[#53c619] px-3 py-1.5 rounded-full hover:opacity-90 inline-flex items-center gap-1"
          >
            Built by @koshik.ai
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </footer>
  );
}
