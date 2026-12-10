import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import fs from "node:fs";
import path from "node:path";
import { parseWhatsAppChat } from "@/lib/parser/chat-parser";
import { extractChatTextFromBuffer } from "@/lib/parser/zip-extractor";

describe("WhatsApp Chat Parser", () => {
  it("parses Android 12-hour and 24-hour lines with multiline content", () => {
    const raw = [
      "12/06/2026, 10:32 PM - Koshik: Hello bro",
      "Line two of same message",
      "12/06/2026, 22:35 - Friend: What's up?",
      "12/06/2026, 22:36 - Koshik: <Media omitted>",
      "12/06/2026, 22:37 - Friend: This message was deleted",
      "12/06/2026, 22:38 - Messages and calls are end-to-end encrypted.",
    ].join("\n");

    const res = parseWhatsAppChat(raw);
    expect(res.quality.detectedPlatform).toBe("android");
    expect(res.quality.detectedDateOrder).toBe("DMY");
    expect(res.participants).toEqual(["Koshik", "Friend"]);
    expect(res.messages).toHaveLength(5);
    expect(res.messages[0].content).toBe("Hello bro\nLine two of same message");
    expect(res.messages[2].type).toBe("media");
    expect(res.messages[3].type).toBe("deleted");
    expect(res.messages[4].type).toBe("system");
    expect(res.messages[4].sender).toBeNull();
  });

  it("parses iOS bracketed lines with narrow NBSP and Unicode direction markers", () => {
    const raw = [
      "\u200e[18/07/2026, 9:15:02\u202fAM] Dr. A. P. J.: Namaste 🙏",
      "[18/07/2026, 21:20:45] +91 98765 43210: Kaise ho bhai?",
      "[18/07/2026, 21:21:00] \u200eDr. A. P. J. created group \"Squad: 2026\"",
    ].join("\n");

    const res = parseWhatsAppChat(raw);
    expect(res.quality.detectedPlatform).toBe("ios");
    expect(res.quality.detectedDateOrder).toBe("DMY");
    expect(res.participants).toContain("Dr. A. P. J.");
    expect(res.participants).toContain("+91 98765 43210");
    expect(res.messages[2].type).toBe("system");
  });

  it("detects ambiguous dates when day and month are both <= 12 and honors manual override", () => {
    const raw = [
      "03/04/2026, 10:00 AM - Alice: First",
      "05/06/2026, 11:00 AM - Bob: Second",
    ].join("\n");

    const autoRes = parseWhatsAppChat(raw);
    expect(autoRes.quality.isDateAmbiguous).toBe(true);

    const mdyRes = parseWhatsAppChat(raw, { dateOrder: "MDY" });
    expect(mdyRes.quality.detectedDateOrder).toBe("MDY");
    expect(mdyRes.quality.isDateAmbiguous).toBe(false);
    expect(new Date(mdyRes.messages[0].timestamp).getMonth()).toBe(2); // March
  });

  it("supports Hindi Devanagari, Hinglish, and emojis", () => {
    const raw = [
      "21/08/2026, 11:10 PM - Rhea: भाई आज का प्लान क्या है 😂🔥",
      "21/08/2026, 11:11 PM - Sam: Mast scene hai yaar ✨",
    ].join("\n");

    const res = parseWhatsAppChat(raw);
    expect(res.messages).toHaveLength(2);
    expect(res.messages[0].content).toContain("भाई");
  });

  it("extracts chat text from a ZIP containing media and selects the chat .txt", async () => {
    const zip = new JSZip();
    zip.file("IMG-001.jpg", new Uint8Array([1, 2, 3]));
    zip.file(
      "_chat.txt",
      "[14/02/2026, 8:00:00 PM] Rohan: Happy weekend!\n[14/02/2026, 8:01:00 PM] Maya: Yay!"
    );
    const buf = await zip.generateAsync({ type: "arraybuffer" });
    const extracted = await extractChatTextFromBuffer(buf, "WhatsApp Chat.zip");
    expect(extracted.selectedFileName).toBe("_chat.txt");
    expect(extracted.text).toContain("Happy weekend!");
  });

  it("parses the local WhatsApp Web sample chat.txt accurately if present", () => {
    const samplePath = path.resolve(process.cwd(), "chat.txt");
    if (!fs.existsSync(samplePath)) return;
    const raw = fs.readFileSync(samplePath, "utf-8");
    const res = parseWhatsAppChat(raw);
    expect(res.quality.detectedDateOrder).toBe("MDY");
    expect(res.quality.parseConfidence).toBeGreaterThan(0.95);
    expect(res.participants.length).toBe(2);
    expect(res.quality.systemMessages).toBeGreaterThan(0);
    expect(res.quality.parsedMessages).toBeGreaterThan(50);
  });
});
