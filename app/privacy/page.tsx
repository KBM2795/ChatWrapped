import type { Metadata } from "next";
import Link from "next/link";
import { Lock, ShieldCheck, ServerOff, WifiOff, ArrowLeft } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How ChatWrapped keeps your WhatsApp exports 100% private inside your browser memory with zero uploads and zero storage.",
};

export default function PrivacyPage() {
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
            PRIVACY ARCHITECTURE
          </span>
          <h1
            className="text-4xl sm:text-5xl font-black uppercase text-[#18181a]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Your Chats Never Leave Your Device.
          </h1>
          <p className="text-base sm:text-lg text-[#18181a]/80 font-medium">
            No uploads. No accounts. No chat storage. No analytics trackers.
          </p>
        </header>

        <div className="grid sm:grid-cols-2 gap-4">
          {[
            {
              icon: ServerOff,
              title: "Zero Server Uploads",
              body: "ChatWrapped is exported as a static website with no backend database, no API routes, and no upload endpoints. Selected .txt or .zip files are read strictly via the browser File API.",
            },
            {
              icon: Lock,
              title: "Volatile Memory Only",
              body: "Parsed messages exist only in temporary browser memory and a local Web Worker. Nothing is written to LocalStorage, SessionStorage, IndexedDB, or cookies.",
            },
            {
              icon: WifiOff,
              title: "Works Fully Offline",
              body: "Once the page assets load, you can turn off Wi-Fi and mobile data completely. Parsing, Wrapped generation, and PNG card rendering still work 100%.",
            },
            {
              icon: ShieldCheck,
              title: "Identity Masking Built In",
              body: "Phone numbers are automatically masked, you can anonymize all participants, and downloadable Instagram Story cards hide names by default unless you opt in.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="p-6 rounded-2xl border-2 border-[#18181a] bg-[#18181a] text-white space-y-2.5 shadow-[6px_6px_0_rgba(11,11,12,0.2)]"
            >
              <Icon className="w-6 h-6 text-[#53c619]" />
              <h2 className="text-lg font-bold">{title}</h2>
              <p className="text-sm text-white/75 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <section className="p-6 rounded-2xl border-2 border-[#18181a] bg-[#f7f5f0] space-y-4 shadow-[6px_6px_0_#18181a]">
          <h2 className="text-xl font-bold text-[#18181a]">
            Hosting Access Logs vs. Your Private Chat Data
          </h2>
          <p className="text-sm text-[#18181a]/80 leading-relaxed">
            Like any public website hosted on a static CDN (such as Vercel), when your browser first requests the HTML, JavaScript, and CSS files for ChatWrapped, standard infrastructure logs may record the HTTP request (timestamp, requested static asset path, and IP address) purely for security and uptime.
          </p>
          <p className="text-sm text-[#18181a]/80 leading-relaxed">
            <strong>Crucially:</strong> Your WhatsApp chat files, participant names, phone numbers, messages, and generated analytics are never sent over the network, never appear in URLs, and never touch any hosting server or third-party service. Closing or refreshing the tab, or clicking &ldquo;Clear &amp; Reset&rdquo;, terminates the local Web Worker and discards all in-memory chat data.
          </p>
          <p className="text-sm text-[#18181a]/80 leading-relaxed">
            ChatWrapped also enforces a restrictive Content Security Policy (<code>connect-src &apos;self&apos;</code>) and ships all fonts and icons locally — zero third-party analytics, tracking pixels, or external AI APIs are included. This project is open source and verifiable on GitHub at{" "}
            <a
              href="https://github.com/KBM2795/ChatWrapped"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono font-bold underline"
            >
              KBM2795/ChatWrapped
            </a>
            .
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
