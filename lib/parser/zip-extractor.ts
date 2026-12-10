import JSZip from "jszip";

export const MAX_ZIP_BYTES = 120 * 1024 * 1024; // 120 MB compressed limit
export const MAX_TEXT_BYTES = 100 * 1024 * 1024; // 100 MB extracted chat text limit

export interface ZipExtractionResult {
  text: string;
  selectedFileName: string;
  allTextFiles: string[];
}

export class ChatFileError extends Error {
  code:
    | "EMPTY_FILE"
    | "UNSUPPORTED_FORMAT"
    | "FILE_TOO_LARGE"
    | "NO_CHAT_IN_ZIP"
    | "INVALID_ZIP"
    | "INVALID_CHAT";

  constructor(
    code:
      | "EMPTY_FILE"
      | "UNSUPPORTED_FORMAT"
      | "FILE_TOO_LARGE"
      | "NO_CHAT_IN_ZIP"
      | "INVALID_ZIP"
      | "INVALID_CHAT",
    message: string
  ) {
    super(message);
    this.name = "ChatFileError";
    this.code = code;
  }
}

export async function extractChatTextFromBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  preferredZipEntry?: string
): Promise<ZipExtractionResult> {
  if (buffer.byteLength === 0) {
    throw new ChatFileError(
      "EMPTY_FILE",
      "This file looks empty. Please export your WhatsApp chat again and select the .txt or .zip file."
    );
  }

  const lowerName = fileName.toLowerCase();

  if (lowerName.endsWith(".txt")) {
    if (buffer.byteLength > MAX_TEXT_BYTES) {
      throw new ChatFileError(
        "FILE_TOO_LARGE",
        "This text file exceeds the safe 100 MB browser memory limit. Try exporting a single year or without media."
      );
    }
    const text = new TextDecoder("utf-8").decode(buffer);
    if (!text.trim()) {
      throw new ChatFileError(
        "EMPTY_FILE",
        "This text file contains no readable messages."
      );
    }
    return {
      text,
      selectedFileName: fileName,
      allTextFiles: [fileName],
    };
  }

  if (lowerName.endsWith(".zip")) {
    if (buffer.byteLength > MAX_ZIP_BYTES) {
      throw new ChatFileError(
        "FILE_TOO_LARGE",
        "This ZIP archive exceeds the safe 120 MB limit. Export your WhatsApp chat choosing 'Without Media' for a tiny file."
      );
    }

    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(buffer);
    } catch {
      throw new ChatFileError(
        "INVALID_ZIP",
        "Could not open this ZIP archive. Make sure it is an uncorrupted WhatsApp chat export."
      );
    }

    const txtEntries = Object.values(zip.files)
      .filter(
        (entry) =>
          !entry.dir &&
          entry.name.toLowerCase().endsWith(".txt") &&
          !entry.name.startsWith("__MACOSX/")
      )
      .sort((a, b) => {
        // Prioritize standard WhatsApp export names like _chat.txt or WhatsApp Chat with ...
        const score = (n: string) => {
          const base = n.split("/").pop()?.toLowerCase() ?? "";
          if (base === "_chat.txt") return 0;
          if (base.startsWith("whatsapp chat")) return 1;
          return 2;
        };
        return score(a.name) - score(b.name);
      });

    if (txtEntries.length === 0) {
      throw new ChatFileError(
        "NO_CHAT_IN_ZIP",
        "No WhatsApp .txt chat file was found inside this ZIP archive."
      );
    }

    const allTextFiles = txtEntries.map((e) => e.name);
    const chosen =
      (preferredZipEntry &&
        txtEntries.find((e) => e.name === preferredZipEntry)) ||
      txtEntries[0];

    const bytes = await chosen.async("uint8array");
    if (bytes.byteLength > MAX_TEXT_BYTES) {
      throw new ChatFileError(
        "FILE_TOO_LARGE",
        "The extracted chat text exceeds the safe 100 MB browser memory limit."
      );
    }

    const text = new TextDecoder("utf-8").decode(bytes);
    if (!text.trim()) {
      throw new ChatFileError(
        "EMPTY_FILE",
        "The chat text inside this ZIP file is empty."
      );
    }

    return {
      text,
      selectedFileName: chosen.name,
      allTextFiles,
    };
  }

  throw new ChatFileError(
    "UNSUPPORTED_FORMAT",
    "Unsupported file type. Please select a WhatsApp .txt or .zip export."
  );
}
