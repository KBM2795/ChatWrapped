// Fictional synthetic demo conversations for "Try Demo" (zero real user data)

export function generateFictionalIndividualDemoChat(): string {
  const lines: string[] = [
    "12/01/2026, 9:15 AM - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.",
  ];

  const topics = [
    ["Aarav", "Bhai chai peene chale kya? ☕", 0],
    ["Meera", "Haan 10 min mein ready hoon! Scene set hai 😄", 2],
    ["Aarav", "Jaldi aa, samosa khatam ho jayega 😂", 3],
    ["Aarav", "Seriously rush kar", 4],
    ["Meera", "On my wayyy 🏃‍♀️✨", 6],
    ["Aarav", "Mast tha aaj ka session yaar", 420],
    ["Meera", "Bilkul! Next weekend Goa trip plan karein? 🌴", 425],
    ["Aarav", "Pakka scene! Let me send the link https://example.com/trip-ideas", 427],
    ["Meera", "<Media omitted>", 430],
    ["Aarav", "Hahaha epic photo 😂🔥", 432],
    ["Meera", "Bhai kal subah 8 baje uthna hai 💀", 950],
    ["Aarav", "Tu aur 8 AM? Sapne mat dekh 😂", 951],
    ["Meera", "Watch me wake up on time for once ✨", 955],
    ["Aarav", "Neend nahi aa rahi yaar, 2 AM club again 🦉", 1120],
    ["Meera", "Same bro, scrolling reels nonstop 😭", 1122],
    ["Meera", "Yeh dekh meme", 1123],
    ["Meera", "<Media omitted>", 1123],
    ["Aarav", "Dead 💀💀💀", 1124],
  ] as const;

  // Repeat across Jan–Nov 2026 with realistic spacing and variation
  const start = new Date(2026, 0, 12, 9, 30, 0);
  let cursor = start.getTime();

  for (let cycle = 0; cycle < 45; cycle++) {
    const dayJump = (cycle % 4 === 0 ? 5 : 2) * 86_400_000;
    cursor += dayJump;
    for (let i = 0; i < topics.length; i++) {
      const [sender, text, offsetMin] = topics[i];
      // Shift some cycles into midnight-3 AM for authentic Night Owl stats
      const extraHour = cycle % 5 === 0 && i >= 13 ? 180 : 0;
      const msgDate = new Date(cursor + (offsetMin + extraHour) * 60_000);
      const dd = String(msgDate.getDate()).padStart(2, "0");
      const mm = String(msgDate.getMonth() + 1).padStart(2, "0");
      const yyyy = msgDate.getFullYear();
      let hh = msgDate.getHours();
      const min = String(msgDate.getMinutes()).padStart(2, "0");
      const ampm = hh >= 12 ? "PM" : "AM";
      hh = hh % 12 || 12;
      lines.push(`${dd}/${mm}/${yyyy}, ${hh}:${min} ${ampm} - ${sender}: ${text}`);
    }
  }

  return lines.join("\n");
}

export function generateFictionalGroupDemoChat(): string {
  const lines: string[] = [
    "[15/01/2026, 10:00:00 AM] ‎Messages and calls are end-to-end encrypted.",
    "[15/01/2026, 10:01:00 AM] ‎Rohan created group \"Weekend Squad (Fictional)\"",
  ];

  const script: Array<[string, string, number]> = [
    ["Rohan", "Guys weekend plan kya hai? 🔥", 0],
    ["Zoya", "Main toh ready hoon, bas venue batao ✨", 4],
    ["Kabir", "Bhai koi budget friendly jagah rakho pls 😂", 7],
    ["Rohan", "Chalo hill station drive? 🚗💨", 12],
    ["Rohan", "Check this out https://example.com/route-map", 13],
    ["Ananya", "Count me in! Snacks main laungi 🍕", 25],
    ["Dev", "👍", 95],
    ["Zoya", "Dev bhai ne ek emoji mein haan bol diya 😭", 97],
    ["Kabir", "Classic Dev energy 💀", 99],
    ["Rohan", "<Media omitted>", 110],
    ["Ananya", "Honestly the funniest sticker in this group 😂😂", 112],
    ["Rohan", "Guys 1:30 AM ho gaya koi jaag raha hai kya? 🦉", 930],
    ["Kabir", "Haan bhai neend gayab hai, coffee chal rahi hai ☕", 933],
    ["Zoya", "Tum dono sote kab ho yaar 😭", 936],
    ["Rohan", "Sleep is a myth", 937],
    ["Rohan", "Kal subah sab time pe aa jana warna main akela nikal jaunga", 938],
    ["Ananya", "Main ek poora checklist bana ke bhej rahi hoon: water bottles, power bank, sunglasses, camera, snacks, playlist, and extra hoodies for the evening chill because weather forecast says windy!", 960],
    ["Kabir", "Bhai novel likh diya 😂", 963],
  ];

  let cursor = new Date(2026, 0, 16, 10, 0, 0).getTime();

  for (let cycle = 0; cycle < 38; cycle++) {
    cursor += (cycle % 3 === 0 ? 7 : 3) * 86_400_000;
    for (let i = 0; i < script.length; i++) {
      const [sender, text, offsetMin] = script[i];
      // Dev speaks rarely so Silent Member award triggers cleanly
      if (sender === "Dev" && cycle % 4 !== 0) continue;
      const msgDate = new Date(cursor + offsetMin * 60_000);
      const dd = String(msgDate.getDate()).padStart(2, "0");
      const mm = String(msgDate.getMonth() + 1).padStart(2, "0");
      const yyyy = msgDate.getFullYear();
      let hh = msgDate.getHours();
      const min = String(msgDate.getMinutes()).padStart(2, "0");
      const sec = String(msgDate.getSeconds()).padStart(2, "0");
      const ampm = hh >= 12 ? "PM" : "AM";
      hh = hh % 12 || 12;
      lines.push(`[${dd}/${mm}/${yyyy}, ${hh}:${min}:${sec} ${ampm}] ${sender}: ${text}`);
    }
  }

  return lines.join("\n");
}
