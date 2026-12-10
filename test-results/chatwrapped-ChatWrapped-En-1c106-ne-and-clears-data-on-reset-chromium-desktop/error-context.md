# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: chatwrapped.spec.ts >> ChatWrapped End-to-End Verification >> uploads synthetic .txt export, configures, works offline, and clears data on reset
- Location: tests/e2e/chatwrapped.spec.ts:86:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: /Configure your Wrapped/i })
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: /Configure your Wrapped/i }) with timeout 10000ms
  - waiting for getByRole('heading', { name: /Configure your Wrapped/i })

```

```yaml
- banner:
  - link "CW CHATWRAPPED":
    - /url: /
  - navigation:
    - link "Privacy":
      - /url: /privacy
    - link "About":
      - /url: /about
    - text: OFFLINE MODE
- main:
  - text: 100% Browser-Only Privacy Individual + Group Chats
  - heading "Your WhatsApp. Wrapped." [level=1]
  - paragraph: Find out who texts first, who replies late, who never stops talking and what your conversations say about your year.
  - button "Create My Wrapped"
  - button "Try Demo"
  - button "Try Group Demo (Fictional)"
  - paragraph: Your chats never leave your device. No uploads. No accounts. No chat storage.
  - text: DEMO PREVIEW // FICTIONAL 24,862 Messages exchanged this year
  - paragraph: Built for 1-on-1 & group chaos. English + Hinglish.
  - text: 9:16 STORY READY @KOSHIK.AI FICTIONAL EXAMPLES
  - heading "Inside your Wrapped story" [level=2]
  - text: All stats below are illustrative demo examples FICTIONAL PREVIEW // TOTAL 12,482 Messages exchanged
  - paragraph: 287 days active across your year
  - text: FICTIONAL PREVIEW // SPEED 42s Your fastest replier
  - paragraph: 84% of replies sent under 5 mins
  - text: FICTIONAL PREVIEW // VOCAB BHAI Your most used word
  - paragraph: Used 1,104 times in late-night threads
  - text: FICTIONAL PREVIEW // GROUP SILENT The group chat's quietest member
  - paragraph: Reads every meme, replies once a week
  - text: "01"
  - heading "Export your WhatsApp chat" [level=3]
  - paragraph: Open any individual or group chat on Android or iPhone and tap Export Chat → Without Media.
  - text: "02"
  - heading "Select the file locally" [level=3]
  - paragraph: Drop your .txt or .zip right into ChatWrapped. Everything runs inside a local browser Web Worker.
  - text: "03"
  - heading "Discover your Wrapped" [level=3]
  - paragraph: Swipe through your animated 9:16 story, unlock awards, and export privacy-safe Instagram Story PNGs.
  - button "STEP-BY-STEP GUIDE How to export your WhatsApp chat (Android, iPhone & Desktop)":
    - text: STEP-BY-STEP GUIDE
    - heading "How to export your WhatsApp chat (Android, iPhone & Desktop)" [level=3]
  - text: LOCAL FILE ANALYZER
  - heading "Select your WhatsApp export" [level=2]
  - text: Supports .txt and .zip (without media recommended)
  - button "Choose WhatsApp chat export file"
  - text: ANALYZING LOCALLY IN BROWSER WORKER Processing… 10% complete
  - button "Cancel"
- contentinfo:
  - text: CHATWRAPPED YOUR CHATS. YOUR YEAR. YOUR DEVICE.
  - paragraph: ChatWrapped is an independent, privacy-first web project and is not affiliated with, endorsed by, or connected to WhatsApp, Meta, or Spotify.
  - link "Privacy Policy":
    - /url: /privacy
  - link "About":
    - /url: /about
  - link "Built by @koshik.ai":
    - /url: https://www.instagram.com/koshik.ai/
- alert
```

# Test source

```ts
  12  |         !url.startsWith("data:") &&
  13  |         !url.startsWith("blob:")
  14  |       ) {
  15  |         externalRequests.push(url);
  16  |       }
  17  |     });
  18  | 
  19  |     await page.goto("/");
  20  |     await expect(
  21  |       page.getByRole("heading", { name: /Your WhatsApp\.\s*Wrapped\./i })
  22  |     ).toBeVisible();
  23  |     await expect(
  24  |       page.getByText(/Your chats never leave your device/i)
  25  |     ).toBeVisible();
  26  | 
  27  |     // Expand export instructions
  28  |     await page
  29  |       .getByRole("button", { name: /How to export your WhatsApp chat/i })
  30  |       .click();
  31  |     await expect(page.getByText("Android WhatsApp Export")).toBeVisible();
  32  | 
  33  |     // Launch Individual Demo
  34  |     await page.getByRole("button", { name: "Try Demo" }).click();
  35  |     const dialog = page.getByRole("dialog", {
  36  |       name: "ChatWrapped Story Player",
  37  |     });
  38  |     await expect(dialog).toBeVisible();
  39  |     await expect(
  40  |       dialog.getByText(/Your chats had a story this year/i)
  41  |     ).toBeVisible();
  42  | 
  43  |     // Keyboard navigation to slide 2
  44  |     await page.keyboard.press("ArrowRight");
  45  |     await expect(dialog.getByText(/TOTAL MESSAGES/i)).toBeVisible();
  46  | 
  47  |     // Open Share Card Studio
  48  |     await dialog
  49  |       .getByRole("button", { name: "Share or download this card" })
  50  |       .click();
  51  |     const shareModal = page.getByRole("dialog", {
  52  |       name: "Customize and download share card",
  53  |     });
  54  |     await expect(shareModal).toBeVisible();
  55  |     // Privacy default: hide names checked by default
  56  |     await expect(
  57  |       shareModal.getByRole("checkbox", {
  58  |         name: /Hide names & phone numbers/i,
  59  |       })
  60  |     ).toBeChecked();
  61  |     await expect(
  62  |       shareModal.getByAltText("ChatWrapped share card preview")
  63  |     ).toBeVisible({ timeout: 10000 });
  64  |     await shareModal.getByRole("button", { name: "Close share modal" }).click();
  65  | 
  66  |     // Open Detailed Analytics Dashboard
  67  |     await dialog
  68  |       .getByRole("button", { name: "Open detailed analytics" })
  69  |       .click();
  70  |     await expect(
  71  |       page.getByRole("heading", { name: /Deep Dive Stats/i })
  72  |     ).toBeVisible();
  73  | 
  74  |     // Verify no persistent chat storage & no external network requests
  75  |     const storageCounts = await page.evaluate(() => ({
  76  |       local: window.localStorage.length,
  77  |       session: window.sessionStorage.length,
  78  |       cookies: document.cookie.length,
  79  |     }));
  80  |     expect(storageCounts.local).toBe(0);
  81  |     expect(storageCounts.session).toBe(0);
  82  |     expect(storageCounts.cookies).toBe(0);
  83  |     expect(externalRequests).toEqual([]);
  84  |   });
  85  | 
  86  |   test("uploads synthetic .txt export, configures, works offline, and clears data on reset", async ({
  87  |     page,
  88  |     context,
  89  |   }) => {
  90  |     await page.goto("/");
  91  | 
  92  |     // Go offline after page assets load
  93  |     await context.setOffline(true);
  94  | 
  95  |     const syntheticChat = [
  96  |       "12/06/2026, 10:30 PM - Aarav: Bhai scene kya hai?",
  97  |       "12/06/2026, 10:32 PM - Kabir: Mast hai yaar! Ready for trip 🔥",
  98  |       "12/06/2026, 10:33 PM - Kabir: Chal 9 AM nikalte hain",
  99  |       "13/06/2026, 01:15 AM - Aarav: Neend nahi aa rahi 😂",
  100 |       "13/06/2026, 01:17 AM - Kabir: Same bhai 😂",
  101 |     ].join("\n");
  102 | 
  103 |     const fileInput = page.getByLabel("Choose WhatsApp chat export file");
  104 |     await fileInput.setInputFiles({
  105 |       name: "synthetic-chat.txt",
  106 |       mimeType: "text/plain",
  107 |       buffer: Buffer.from(syntheticChat, "utf-8"),
  108 |     });
  109 | 
  110 |     await expect(
  111 |       page.getByRole("heading", { name: /Configure your Wrapped/i })
> 112 |     ).toBeVisible({ timeout: 10000 });
      |       ^ Error: expect(locator).toBeVisible() failed
  113 |     await expect(page.getByText("Individual Chat")).toBeVisible();
  114 | 
  115 |     // Switch to Hinglish and launch story offline
  116 |     await page.getByRole("button", { name: "Hinglish" }).click();
  117 |     await page
  118 |       .getByRole("button", { name: /Open My Wrapped Story/i })
  119 |       .click();
  120 | 
  121 |     const dialog = page.getByRole("dialog", {
  122 |       name: "ChatWrapped Story Player",
  123 |     });
  124 |     await expect(dialog).toBeVisible();
  125 | 
  126 |     // Exit back to config and Clear & Reset
  127 |     await page.keyboard.press("Escape");
  128 |     await page.getByRole("button", { name: /Clear & Reset/i }).click();
  129 |     await expect(
  130 |       page.getByRole("heading", { name: /Your WhatsApp\.\s*Wrapped\./i })
  131 |     ).toBeVisible();
  132 | 
  133 |     await context.setOffline(false);
  134 |   });
  135 | 
  136 |   test("has zero horizontal overflow on mobile and loads Privacy & About pages", async ({
  137 |     page,
  138 |   }) => {
  139 |     await page.goto("/");
  140 |     const hasOverflow = await page.evaluate(
  141 |       () => document.documentElement.scrollWidth > document.documentElement.clientWidth
  142 |     );
  143 |     expect(hasOverflow).toBe(false);
  144 | 
  145 |     await page.goto("/privacy");
  146 |     await expect(
  147 |       page.getByRole("heading", { name: /Your Chats Never Leave Your Device/i })
  148 |     ).toBeVisible();
  149 | 
  150 |     await page.goto("/about");
  151 |     await expect(
  152 |       page.getByRole("heading", { name: "ChatWrapped" })
  153 |     ).toBeVisible();
  154 |   });
  155 | });
  156 | 
```