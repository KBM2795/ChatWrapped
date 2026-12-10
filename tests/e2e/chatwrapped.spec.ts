import { expect, test } from "@playwright/test";

test.describe("ChatWrapped End-to-End Verification", () => {
  test("renders landing page, demo story, keyboard navigation, share modal, and dashboard with zero data leaks", async ({
    page,
  }) => {
    const externalRequests: string[] = [];
    page.on("request", (req) => {
      const url = req.url();
      if (
        !url.startsWith("http://127.0.0.1") &&
        !url.startsWith("data:") &&
        !url.startsWith("blob:")
      ) {
        externalRequests.push(url);
      }
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Your WhatsApp\.\s*Wrapped\./i })
    ).toBeVisible();
    await expect(
      page.getByText(/Your chats never leave your device/i)
    ).toBeVisible();

    // Expand export instructions
    await page
      .getByRole("button", { name: /How to export your WhatsApp chat/i })
      .click();
    await expect(page.getByText("Android WhatsApp Export")).toBeVisible();

    // Launch Individual Demo
    await page.getByRole("button", { name: "Try Demo" }).click();
    const dialog = page.getByRole("dialog", {
      name: "ChatWrapped Story Player",
    });
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByText(/Your chats had a story this year/i)
    ).toBeVisible();

    // Keyboard navigation to slide 2
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText(/TOTAL MESSAGES/i)).toBeVisible();

    // Open Share Modal (2 options: Share Website Link + Download Slideshow Video with Song)
    await dialog
      .getByRole("button", { name: "Share or download this card" })
      .click();
    const shareModal = page.getByRole("dialog", {
      name: "Share or download ChatWrapped",
    });
    await expect(shareModal).toBeVisible();
    await expect(
      shareModal.getByRole("button", { name: /Share Website Link/i })
    ).toBeVisible();
    await expect(
      shareModal.getByRole("button", { name: /Download Slideshow Video with Song/i })
    ).toBeVisible();
    // Privacy default: hide names checked by default
    await expect(
      shareModal.getByRole("checkbox", {
        name: /Hide names & phone numbers/i,
      })
    ).toBeChecked();
    await shareModal.getByRole("button", { name: "Close share modal" }).click();

    // Open Detailed Analytics Dashboard
    await dialog
      .getByRole("button", { name: "Open detailed analytics" })
      .click();
    await expect(
      page.getByRole("heading", { name: /Deep Dive Stats/i })
    ).toBeVisible();

    // Verify no persistent chat storage & no external network requests
    const storageCounts = await page.evaluate(() => ({
      local: window.localStorage.length,
      session: window.sessionStorage.length,
      cookies: document.cookie.length,
    }));
    expect(storageCounts.local).toBe(0);
    expect(storageCounts.session).toBe(0);
    expect(storageCounts.cookies).toBe(0);
    expect(externalRequests).toEqual([]);
  });

  test("uploads synthetic .txt export, configures, works offline, and clears data on reset", async ({
    page,
    context,
  }) => {
    await page.goto("/");

    // Go offline after page assets load
    await context.setOffline(true);

    const syntheticChat = [
      "12/06/2026, 10:30 PM - Aarav: Bhai scene kya hai?",
      "12/06/2026, 10:32 PM - Kabir: Mast hai yaar! Ready for trip 🔥",
      "12/06/2026, 10:33 PM - Kabir: Chal 9 AM nikalte hain",
      "13/06/2026, 01:15 AM - Aarav: Neend nahi aa rahi 😂",
      "13/06/2026, 01:17 AM - Kabir: Same bhai 😂",
    ].join("\n");

    const fileInput = page.getByLabel("Choose WhatsApp chat export file");
    await fileInput.setInputFiles({
      name: "synthetic-chat.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(syntheticChat, "utf-8"),
    });

    await expect(
      page.getByRole("heading", { name: /Configure your Wrapped/i })
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText("Individual Chat")).toBeVisible();

    // Switch to Hinglish and launch story offline
    await page.getByRole("button", { name: "Hinglish" }).click();
    await page
      .getByRole("button", { name: /Open My Wrapped Story/i })
      .click();

    const dialog = page.getByRole("dialog", {
      name: "ChatWrapped Story Player",
    });
    await expect(dialog).toBeVisible();

    // Exit back to config and Clear & Reset
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Clear & Reset/i }).click();
    await expect(
      page.getByRole("heading", { name: /Your WhatsApp\.\s*Wrapped\./i })
    ).toBeVisible();

    await context.setOffline(false);
  });

  test("has zero horizontal overflow on mobile and loads Privacy & About pages", async ({
    page,
  }) => {
    await page.goto("/");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);

    await page.goto("/privacy");
    await expect(
      page.getByRole("heading", { name: /Your Chats Never Leave Your Device/i })
    ).toBeVisible();

    await page.goto("/about");
    await expect(
      page.getByRole("heading", { name: "ChatWrapped" })
    ).toBeVisible();
  });
});
