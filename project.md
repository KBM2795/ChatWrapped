# Build ChatWrapped — WhatsApp Wrapped

## 1. Project Overview

Build a production-ready, privacy-first web application called **ChatWrapped**, inspired by the interactive storytelling experience of Spotify Wrapped.

The application allows users to select their exported WhatsApp conversations and generate a beautiful, personalised yearly recap of their texting habits, friendships and group conversations.

The experience should feel like opening Spotify Wrapped, not using a conventional analytics dashboard.

The application must support both:

- Individual WhatsApp conversations.
- WhatsApp group conversations.

Users should be able to view animated statistics, discover funny personalised awards and share their results on Instagram Stories.

Tagline: **Your Chats. Your Year. Your Device.**

Branding: **Built by @koshik.ai**

The application will be publicly hosted on Vercel and available for everyone to use for free.

---

## 2. Technology Stack

Use:

- Next.js with App Router
- TypeScript
- Tailwind CSS
- shadcn/ui for utility components
- Motion for animations
- Lucide React icons
- Recharts where charts are necessary
- Browser File API for reading chat files
- Web Workers for large file processing
- JSZip for extracting supported ZIP exports locally
- HTML Canvas for downloadable share cards
- Vitest for analytics and parser tests
- Playwright for browser testing

Configure Next.js with static export:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
```

Do not create a backend, database, API routes, Server Actions, authentication system or external AI integrations.

All processing must happen inside the user's browser.

---

## 3. Strict Privacy Requirements

Privacy is the main selling point of this application.

Implement the following requirements:

- Never upload WhatsApp chat files to any server.
- Never transmit messages, participant names, phone numbers or analytics results.
- Read selected files using the browser File API.
- Perform parsing and analytics entirely on the client side.
- Store chat data only in temporary browser memory.
- Do not store chat contents in LocalStorage, IndexedDB, cookies or persistent caches.
- Do not install analytics, tracking pixels, Vercel Analytics or session recording tools.
- Do not load external fonts, scripts or assets during analysis.
- Bundle all necessary assets locally.
- Clear chat data when the user resets or reloads the application.
- Terminate processing workers and release unnecessary file references when analysis is complete.
- Do not include private information in URLs, browser logs or error reports.
- Do not request access to WhatsApp accounts or credentials.

Add a restrictive Content Security Policy suitable for the static application. Prevent unnecessary external network connections.

The application should continue working after the initial page and required assets have loaded, even if the user disconnects from the internet.

Add a visible privacy message:

**Your chats never leave your device. No uploads. No accounts. No chat storage.**

Provide a Privacy page explaining how the application works, including the distinction between ordinary hosting access logs and private chat data.

---

## 4. Cross-Platform Compatibility

The application must support:

- Android phones using Chrome and other modern browsers.
- iPhones using Safari and Chrome.
- Android tablets and iPads.
- Desktop Chrome, Firefox, Safari and Edge.
- Windows, macOS and Linux.

Support WhatsApp chat exports generated on:

- WhatsApp for Android.
- WhatsApp for iOS.
- WhatsApp Business where the exported format is compatible.

Support desktop users who transfer exported WhatsApp files from their phones.

Do not scrape WhatsApp Web, access browser sessions, require QR-code authentication or use unofficial WhatsApp APIs.

If WhatsApp Web does not provide native chat export functionality, clearly explain that users need to export their conversation from their phone first.

### Supported file types

- .txt
- .zip containing a WhatsApp chat text export

When a ZIP file contains media, ignore the media and extract only the required chat text.

Apply safe limits to compressed and decompressed file sizes to prevent memory exhaustion.

Provide both:

- Native mobile file picker.
- Desktop drag-and-drop interface.

Never require users to manually modify their chat export.

---

## 5. Landing Page

Create a visually impressive, mobile-first landing page.

The design should be inspired by Spotify Wrapped, with original branding and visual assets.

### Hero section

Display:

**Your WhatsApp. Wrapped.**

Subtitle:

"Find out who texts first, who replies late, who never stops talking and what your conversations say about your year."

Primary CTA:

**Create My Wrapped**

Secondary CTA:

**Try Demo**

The demo must use clearly labelled fictional chat data.

### Visual design

- Oversized bold typography.
- Vibrant colours.
- Abstract geometric shapes.
- Animated decorative elements.
- Playful layouts.
- Strong contrast.
- Modern editorial design.
- Smooth scrolling.
- Mobile-first interactions.

Include preview cards showing fictional examples:

- 12,482 messages exchanged.
- Your fastest replier.
- Your most used word.
- The group chat's biggest ghoster.

Add a prominent privacy indicator.

Include a simple three-stage explanation:

1. Export your WhatsApp chat.
2. Select the file.
3. Discover your Wrapped.

Include expandable instructions for Android, iPhone and desktop users.

---

## 6. Chat Export Instructions

Create clear, illustrated or icon-based instructions within the application.

### Android

1. Open WhatsApp.
2. Open an individual or group conversation.
3. Open the three-dot menu.
4. Select More, where applicable.
5. Select Export Chat.
6. Choose Without Media.
7. Save or share the exported file to an accessible location.
8. Select the file in ChatWrapped.

### iOS

1. Open WhatsApp.
2. Open an individual or group conversation.
3. Tap the contact or group name.
4. Select Export Chat.
5. Choose Without Media.
6. Save the export to Files.
7. Select the exported TXT or ZIP file in ChatWrapped.

### Desktop and WhatsApp Web users

Explain how to export a chat from a phone and transfer the file to the computer.

Do not claim native WhatsApp Web export support unless it is officially available and verified.

Account for differences in WhatsApp menu labels and operating system versions.

---

## 7. Chat Parsing Engine

Build a robust WhatsApp chat parser.

Do not rely on a single regular expression that only supports one device or date format.

Handle common Android formats:

```text
12/06/2026, 10:32 PM - Koshik: Hello bro
12/06/2026, 22:32 - Friend: What's up?
```

Handle common iOS formats:

```text
[12/06/2026, 10:32:45 PM] Koshik: Hello bro
[12/06/2026, 22:32:45] Friend: What's up?
```

Support:

- DD/MM/YYYY
- MM/DD/YYYY
- YYYY/MM/DD
- Two-digit years
- 12-hour and 24-hour timestamps
- Optional seconds
- Different date separators
- Unicode direction markers
- Unicode spaces
- Multiline messages
- Emoji messages
- Hindi and Hinglish messages
- Participant names containing punctuation
- Phone numbers as participant names
- Media placeholders
- Deleted message placeholders
- System-generated messages
- Group join and leave notifications
- Group name changes
- Encryption notices

Automatically detect date formats where possible.

When dates are ambiguous, provide a date-format selector instead of silently guessing.

Preserve chronological message ordering and account for the precision of exported timestamps.

Do not mistake multiline message content for a new message.

### Parsed message structure

```typescript
interface ChatMessage {
  id: string;
  timestamp: number;
  sender: string | null;
  content: string;
  type: "text" | "media" | "system" | "deleted";
}
```

Exclude system messages from participant message counts and conversational analytics.

Track unsupported or unparsed entries and show a warning if parsing quality is low.

---

## 8. Conversation Detection and Configuration

Automatically identify the participants in the exported chat.

Suggest:

- Individual chat when two participants are detected.
- Group chat when more than two participants are detected.

Allow the user to override the detected conversation type because inactive group members may not appear in an export.

After parsing, display:

- Detected conversation type.
- Number of active participants.
- Available date range.
- Number of parsed messages.
- Available years.

Ask the user to select which participant represents them.

Allow the user to:

- Select a specific year.
- Analyse all available messages.
- Select a custom date range.
- Rename participants using display aliases.
- Hide phone numbers and personal names.
- Exclude selected participants from group analytics.
- Choose English or Hinglish for the Wrapped experience.

Default to the current year when messages are available for that year.

Always display the actual date range covered by the export.

Do not claim to analyse an entire year if the exported file only contains part of it.

---

## 9. Individual Chat Analytics

For individual conversations, calculate the following statistics.

### Friendship in Numbers

- Total messages exchanged.
- Total messages sent by each participant.
- Total words written.
- Number of active conversation days.
- First and last message timestamps.
- Longest consecutive active-day streak.
- Most active month.
- Most active day.
- Most active hour.

### The Fast Replier

Calculate:

- Median reply time per participant.
- Average reply time per participant.
- Number of measured replies.
- Fastest recorded reply.
- Percentage of replies within five minutes.
- Percentage of replies within one hour.

Define a reply as the first message from one participant following a consecutive sequence of messages from the other participant.

Do not count every consecutive message as a separate reply.

Exclude conversation breaks longer than a configurable threshold from the primary reply-time metric.

Default threshold: six hours.

Display excluded long gaps separately.

Do not treat an unanswered message as a confirmed reply or proof of intentional ghosting.

### The Conversation Starter

Identify who starts conversations more frequently.

Define a new conversation session as a message following at least six hours of inactivity.

Show the number and percentage of sessions initiated by each participant.

Allow the inactivity threshold to be configured.

### The Double Texter

Calculate:

- Number of consecutive message sequences.
- Number of sequences containing two or more messages.
- Longest consecutive message sequence.
- Participant with the most double-texting sequences.

Treat double-texting as a playful descriptive metric, not evidence of desperation.

### The Night Owl

Calculate:

- Messages sent between midnight and 5 AM.
- Most active late-night hour.
- Participant who sends the most late-night messages.

Use the local clock time represented in the chat export.

### Word of the Year

Calculate:

- Most frequently used meaningful words.
- Most used words per participant.
- Most frequently used emojis.
- Most frequently used Hinglish words.
- Most frequently used short phrases.

Support English, Hindi in Devanagari and Roman Hindi.

Use Unicode-aware tokenisation.

Ignore common stop words, URLs, phone numbers and media placeholders.

Avoid displaying potentially sensitive tokens on shareable cards by default.

### Other statistics

- Longest message by word count, without displaying its content by default.
- Total media placeholders.
- Total links shared.
- Most active weekday.
- Most active weekend.

Only report information that is actually available in the chat export.

---

## 10. Group Chat Analytics

Create a separate Wrapped experience for group conversations.

Do not simply reuse individual-chat statistics for every group.

### Group Overview

Calculate:

- Total messages.
- Number of active participants.
- Number of active days.
- Most active month.
- Busiest day.
- Most active hour.
- Average messages per active day.

### Group Leaderboard

Display:

- Top five most active members.
- Message counts per participant.
- Percentage contribution.
- Participant rankings.
- Most consistent members.

### Group Awards

Generate funny, personalised awards based on real statistics.

Possible awards:

- The Group CEO — highest message count.
- The Silent Member — lowest message count among active participants.
- The Night Owl — most late-night messages.
- The Conversation Starter — starts the most conversation sessions.
- The Emoji Dealer — sends the most emojis.
- The Essay Writer — highest average message length.
- The Meme Supplier — most identifiable media placeholders.
- The Link Dealer — shares the most links.
- The Double Texter — most consecutive message sequences.
- The Weekend Warrior — most weekend messages.

Use appropriate minimum activity thresholds to avoid awarding someone based on one or two messages.

When a metric has insufficient data, skip that award.

Handle ties fairly.

Do not generate claims about someone's personality or intentions based solely on messaging statistics.

### Group Reply Metrics

Do not assume that every message is a response to the immediately preceding participant.

WhatsApp text exports generally lack sufficient reply relationships to calculate reliable individual group reply times.

Use clearly labelled group activity or response-gap statistics instead.

Do not assign a group member the title of slowest replier unless the available data genuinely supports that measurement.

---

## 11. Spotify Wrapped-Inspired Story Experience

This is the most important design requirement.

Create a fullscreen, interactive, animated story experience.

Do not display results as a generic scrolling dashboard.

Use original visuals inspired by the energy and storytelling style of Spotify Wrapped, without copying Spotify logos, exact artwork or suggesting official affiliation.

### Story layout

- Vertical 9:16 composition.
- Fullscreen presentation on mobile.
- Centred phone-shaped story experience on desktop.
- Story progress indicators at the top.
- Tap left to go backward.
- Tap right to go forward.
- Swipe navigation.
- Keyboard navigation on desktop.
- Pause and resume.
- Optional automatic progression.
- Exit story button.
- Replay story button.

Default story progression should be manual so users have enough time to read and record each slide.

Each slide should have a unique colour palette and visual composition.

### Visual direction

Use:

- Huge animated numbers.
- Expressive typography.
- Kinetic text.
- Abstract geometric shapes.
- Playful gradients.
- Animated counters.
- Circular typography where appropriate.
- Bold charts.
- Animated emoji patterns.
- Smooth slide transitions.
- Confetti for awards.
- Original abstract backgrounds.

Suggested colour themes:

- Lime green and deep purple.
- Hot pink and orange.
- Electric blue and yellow.
- Forest green and cream.
- Black and neon green.
- Coral and violet.

Avoid making every slide look identical.

---

## 12. Individual Wrapped Story Sequence

Create approximately 10–12 story slides, skipping slides when the required data is unavailable.

### Slide 1 — Introduction

"Your chats had a story this year."

Display the selected year and participant names or aliases.

### Slide 2 — Total Messages

"You exchanged 24,862 messages."

Animate the message count prominently.

### Slide 3 — Who Talks More?

Show both participants' contribution percentages using a bold visual comparison.

### Slide 4 — Reply Speed

"One of you replies faster."

Display both median reply times and a short explanation of the metric.

Use a playful racing animation.

### Slide 5 — Conversation Starter

"Someone always starts the conversation."

Reveal who initiated more conversation sessions.

### Slide 6 — Double Texting

"One message was never enough."

Reveal the participant with more consecutive message sequences.

### Slide 7 — Night Owl

"Sleep is apparently optional."

Show late-night activity and the most active hour.

### Slide 8 — Word of the Year

"Your vocabulary this year was basically..."

Reveal the most used meaningful word with animated typography.

### Slide 9 — Favourite Emoji

Display the most used emoji in a large animated composition.

### Slide 10 — Peak Chatting Month

Display the monthly activity chart and reveal the busiest month.

### Slide 11 — Your Chat Awards

Display personalised awards for both participants.

### Slide 12 — Final Wrapped Card

Display a beautiful summary of the most interesting statistics.

Include:

- Year.
- Participant aliases.
- Total messages.
- Reply-time comparison.
- Top word.
- Top emoji.
- Conversation starter.
- Share and download buttons.
- Built by @koshik.ai branding.

All numbers shown in the specification are illustrative examples. Actual story values must come from the selected file.

---

## 13. Group Wrapped Story Sequence

Create a dedicated group conversation experience.

### Slide 1 — Group Introduction

"Your group chat had quite a year."

### Slide 2 — Total Chaos

Reveal total messages and active participants.

### Slide 3 — The Group Leaderboard

Animated ranking of the top five most active members.

### Slide 4 — The Group CEO

Reveal the most active participant.

### Slide 5 — The Silent Member

Reveal the least active eligible participant.

### Slide 6 — The Night Owl

Reveal who messages most between midnight and 5 AM.

### Slide 7 — The Emoji Dealer

Reveal the participant who sends the most emojis.

### Slide 8 — The Essay Writer

Reveal the participant with the highest average text message length.

### Slide 9 — The Busiest Day

Show the day with the highest message count.

### Slide 10 — Group Vocabulary

Reveal popular words and emojis.

### Slide 11 — Group Awards

Show personalised awards for eligible participants.

### Slide 12 — Group Summary

Create a shareable group Wrapped card featuring the key statistics and awards.

Support groups with many participants without overflowing the screen.

Allow participants to be anonymised.

---

## 14. English and Hinglish Storytelling

Provide English and Hinglish language options.

Use template-based storytelling generated locally.

Do not use AI APIs for captions or award descriptions.

Example English captions:

- "Someone was carrying this conversation."
- "You were definitely not sleeping."
- "One message was never enough."
- "Your chat had its own language."

Example Hinglish captions:

- "Dosti kaun nibha raha hai?"
- "Bhai, reply dene mein itna time?"
- "Tum dono sote kab ho?"
- "Ek message se mann nahi bharta?"
- "Group ka asli CEO mil gaya."
- "Itni baatein karte kya ho?"
- "Tumhara favourite word mil gaya."

Keep captions playful, friendly and natural.

Avoid abusive or unnecessarily insulting descriptions.

---

## 15. Shareable Instagram Cards

Allow users to download every story slide as a PNG image.

Generate images entirely inside the browser using HTML Canvas or a reliable local image-rendering library.

### Supported export sizes

- Instagram Story: 1080 × 1920.
- Instagram Feed: 1080 × 1350.
- Square: 1080 × 1080.

Create dedicated share-card designs rather than simply capturing navigation buttons and the entire website.

Include:

- Selected statistics.
- Original visual design.
- Year.
- Optional participant aliases.
- ChatWrapped branding.
- Built by @koshik.ai.
- Application URL.

Names and phone numbers should be hidden by default in downloadable cards.

Allow users to preview and edit which information is included.

Use native Web Share API file sharing when supported.

Provide a download fallback for unsupported browsers.

Support iOS Safari's image download and share behaviour.

Do not upload images to a server to generate share links.

---

## 16. Detailed Analytics View

After the Wrapped stories finish, offer an optional detailed statistics dashboard.

Include:

- Monthly message chart.
- Hourly activity heatmap.
- Weekday distribution.
- Participant contribution chart.
- Reply-time distribution for individual chats.
- Top words.
- Top emojis.
- Conversation session statistics.
- Group member leaderboard.

This dashboard is secondary to the story experience.

Provide clear explanations of how statistics are calculated.

Do not display complete raw conversations by default.

---

## 17. Mobile Experience

Prioritise mobile users because most users will discover the website through Instagram.

Ensure:

- Excellent performance on budget Android phones.
- Compatibility with iOS Safari.
- Responsive typography.
- Touch-friendly buttons.
- No horizontal scrolling.
- Native file picker support.
- Safe-area support for notched devices.
- Dynamic viewport height support using dvh.
- Proper handling of mobile browser navigation bars.
- Smooth swipe gestures.
- Reduced-motion accessibility support.
- Readable story cards on small screens.
- Graceful handling of Instagram's in-app browser.

If file selection or downloads do not work properly in an in-app browser, provide a clear instruction to open the website in Chrome or Safari.

Do not require browser extensions or app installations.

---

## 18. Offline Capability

Ensure the complete analysis flow works without an internet connection after required assets have loaded.

Optionally make the application an installable PWA.

If implementing a service worker:

- Cache static application assets only.
- Never cache imported chat files.
- Never cache analytics results.
- Never persist participant information.
- Ensure updates do not expose previous sessions.

Add an offline status indicator.

Users should be able to:

1. Open ChatWrapped.
2. Disconnect Wi-Fi and mobile data.
3. Select a chat export.
4. Generate all Wrapped stories.
5. Download shareable cards.

All these actions must work without contacting any external service.

---

## 19. Error Handling and Performance

Handle the following cases:

- Empty files.
- Unsupported file formats.
- Invalid WhatsApp exports.
- ZIP files without chat text.
- Multiple chat text files inside a ZIP.
- Ambiguous dates.
- Missing participants.
- Very large conversations.
- Chats with no messages in the selected year.
- Unsupported export formats.
- Incomplete exports.
- Browser memory limitations.

Provide helpful, non-technical error messages.

Use Web Workers for expensive parsing and analytics operations.

Display real processing progress where measurable.

Avoid artificial loading delays.

Implement cancellation support.

Release unnecessary raw message data once analytics are calculated.

Test with small files and large synthetic exports containing hundreds of thousands of messages, subject to realistic device memory constraints.

Do not claim unlimited file-size support.

---

## 20. Application Screens

Build the following screens:

1. Landing page.
2. Chat export instructions.
3. File selection screen.
4. Analysis progress screen.
5. Participant and year configuration.
6. Animated individual Wrapped experience.
7. Animated group Wrapped experience.
8. Share-card preview and export screen.
9. Detailed statistics dashboard.
10. Privacy information page.
11. About and developer information page.

Use client-side state to transition between analysis and story screens.

Do not put sensitive information into route parameters.

---

## 21. Suggested Project Structure

```text
chatwrapped/
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   ├── globals.css
│   ├── privacy/
│   └── about/
├── components/
│   ├── landing/
│   ├── onboarding/
│   ├── file-picker/
│   ├── stories/
│   │   ├── individual/
│   │   ├── group/
│   │   └── shared/
│   ├── analytics/
│   ├── awards/
│   ├── share-cards/
│   └── ui/
├── lib/
│   ├── parser/
│   │   ├── android.ts
│   │   ├── ios.ts
│   │   ├── date-parser.ts
│   │   └── chat-parser.ts
│   ├── analytics/
│   │   ├── messages.ts
│   │   ├── replies.ts
│   │   ├── sessions.ts
│   │   ├── words.ts
│   │   ├── emojis.ts
│   │   └── group.ts
│   ├── awards/
│   ├── storytelling/
│   ├── privacy/
│   └── image-export/
├── workers/
│   └── chat-analyzer.worker.ts
├── hooks/
├── types/
├── public/
├── tests/
├── next.config.ts
└── README.md
```

Keep parsing, analytics and UI logic independent.

---

## 22. Testing Requirements

Write automated tests using synthetic chat data.

Test:

- Android chat parsing.
- iOS chat parsing.
- TXT and ZIP processing.
- Multiline messages.
- Date format ambiguity.
- 12-hour and 24-hour timestamps.
- Hindi, Hinglish and Unicode messages.
- Emoji counting.
- System message filtering.
- Individual chat analytics.
- Group chat analytics.
- Reply-time calculations.
- Conversation session detection.
- Date range filtering.
- Award calculations and ties.
- Missing and insufficient data.
- Share-card image generation.
- Mobile layouts.
- Keyboard and touch navigation.
- Offline analysis.
- Resetting and clearing imported data.

Perform network inspection tests to confirm that selecting and analysing a file sends no private information over the network.

Verify that private data is absent from persistent browser storage.

Test mobile Safari on a real iOS device where possible, in addition to browser emulation.

---

## 23. Branding and SEO

Application name: ChatWrapped

Tagline: Your Chats. Your Year. Your Device.

Developer: Koshik Mehta

Instagram: https://www.instagram.com/koshik.ai/

Suggested deployment URL: https://wrapped.koshik.app/

Add:

- Original application favicon.
- Open Graph image.
- Twitter/X preview metadata.
- Search-friendly page title.
- Clear description of the tool.
- Instagram profile link.
- Optional GitHub repository link.

Include a disclaimer that ChatWrapped is an independent project and is not affiliated with WhatsApp, Meta or Spotify.

Do not use actual Spotify branding or copyrighted Wrapped artwork.

---

## 24. Development Priorities

Implement in this order.

### Phase 1 — Functional MVP

- Next.js static application.
- File selection.
- Android and iOS chat parsing.
- TXT and ZIP support.
- Individual and group analytics.
- Year selection.
- Privacy-first browser-only processing.

### Phase 2 — Wrapped Experience

- Mobile-first story player.
- Animated individual story slides.
- Animated group story slides.
- Personalised awards.
- English and Hinglish captions.

### Phase 3 — Sharing

- Downloadable Instagram Story cards.
- Privacy controls.
- Native sharing support.
- Developer branding.

### Phase 4 — Polish

- Landing page improvements.
- Detailed analytics dashboard.
- Offline support.
- Performance optimisation.
- Cross-browser testing.
- SEO and deployment.

Prioritise completing the core working experience before introducing additional features.

---

## 25. Final Deliverables

Deliver:

- Complete functional Next.js application.
- Beautiful Spotify Wrapped-inspired animated experience.
- Separate individual and group chat experiences.
- Android and iOS export compatibility.
- Mobile and desktop browser support.
- Accurate client-side chat analytics.
- English and Hinglish storytelling.
- Downloadable Instagram Story cards.
- No backend or database.
- No transmission or persistent storage of private chat data.
- Production-ready Vercel configuration.
- Automated tests.
- README explaining installation, analytics methodology, privacy and deployment.

The final product should feel fun, personal, premium and highly shareable.

The most important requirements are privacy, accurate calculations, mobile compatibility and visually engaging storytelling.

Build a real working application, not just a UI prototype. Never fabricate statistics to make the experience more entertaining.