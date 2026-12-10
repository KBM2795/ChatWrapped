import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "About",
  description:
    "About ChatWrapped — Built by Koshik Mehta (@koshik.ai). Your Chats. Your Year. Your Device.",
};

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#18181a] bg-[#53c619] px-3 py-1.5 rounded-full border-2 border-[#18181a]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to ChatWrapped
        </Link>

        <header className="space-y-3">
          <span className="inline-block text-xs font-mono font-bold uppercase px-2.5 py-0.5 bg-[#18181a] text-[#53c619]">
            ABOUT THE PROJECT
          </span>
          <h1
            className="text-4xl sm:text-5xl font-black uppercase text-[#18181a]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            ChatWrapped
          </h1>
          <p className="text-base sm:text-lg text-[#18181a]/80 font-medium">
            Your Chats. Your Year. Your Device.
          </p>
        </header>

        <section className="p-6 sm:p-8 rounded-3xl border-2 border-[#18181a] bg-[#18181a] text-white space-y-5 shadow-[8px_8px_0_rgba(11,11,12,0.22)]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#53c619] text-[#18181a] text-xs font-mono font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            BUILT BY @KOSHIK.AI
          </div>
          <h2 className="text-2xl font-bold">
            Made by Koshik Mehta
          </h2>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            ChatWrapped was designed to give your WhatsApp conversations the playful, maximalist storytelling treatment of a year-end music recap — without ever asking you to trust a server with your private messages.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="https://www.instagram.com/koshik.ai/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#53c619] text-[#18181a] font-bold text-sm hover:bg-[#62d627] transition"
            >
              Follow @koshik.ai on Instagram
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href="https://github.com/KBM2795/ChatWrapped"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#18181a] font-bold text-sm hover:bg-[#efece6] transition"
            >
              GitHub: KBM2795/ChatWrapped
              <ExternalLink className="w-4 h-4" />
            </a>
            <Link
              href="/privacy"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/25 text-white font-semibold text-sm hover:border-[#53c619] transition"
            >
              Read Privacy Guarantees
            </Link>
          </div>
        </section>

        <section className="p-6 rounded-2xl border-2 border-[#18181a] bg-[#f7f5f0] space-y-3 shadow-[6px_6px_0_#18181a]">
          <h3 className="font-bold text-lg text-[#18181a]">
            Independent Project Disclaimer
          </h3>
          <p className="text-sm text-[#18181a]/80 leading-relaxed">
            ChatWrapped is an independent open web application built by Koshik Mehta. It is not affiliated with, sponsored by, or endorsed by WhatsApp LLC, Meta Platforms Inc., or Spotify AB. All story artwork, visual compositions, and analytics logic are original and run locally on your device.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
