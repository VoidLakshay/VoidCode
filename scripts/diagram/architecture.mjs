// Draws docs/architecture.excalidraw and docs/architecture.png (used in the README).
//   node scripts/diagram/architecture.mjs
// To change the picture, edit this file, or open the .excalidraw file on https://excalidraw.com.
// Needs Chrome (see scripts/meerkat3d/gpu.mjs) and internet: Excalidraw is loaded from a CDN.
import fs from "node:fs";
import { openChrome } from "../meerkat3d/gpu.mjs";

const C = {
  white: "#e9ecef",
  grey: "#868e96",
  blue: "#4dabf7",
  green: "#51cf66",
  orange: "#ff922b",
  red: "#ff8787",
  purple: "#b197fc",
  yellow: "#ffd43b",
};
const FILL = {
  blue: "#10222e",
  green: "#12261a",
  orange: "#2b1d0e",
  red: "#2c1618",
  purple: "#1e1a2e",
};

const items = [];

function text(x, y, value, color = C.white, fontSize = 16, extra = {}) {
  items.push({ type: "text", x, y, text: value, strokeColor: color, fontSize, ...extra });
}

function box(x, y, width, height, color, title, options = {}) {
  const {
    lines = "",
    fill = "transparent",
    dashed = false,
    size = 20,
    type = "rectangle",
  } = options;
  items.push({
    type,
    x,
    y,
    width,
    height,
    strokeColor: color,
    backgroundColor: fill,
    fillStyle: "solid",
    strokeStyle: dashed ? "dashed" : "solid",
    roundness: type === "rectangle" ? { type: 3 } : null,
    label: title && !lines ? { text: title, fontSize: size, strokeColor: color } : undefined,
  });
  if (title && lines) {
    text(x + width / 2, y + 16, title, color, size, { textAlign: "center" });
    text(x + width / 2, y + 26 + size * 1.25, lines, C.white, 15, { textAlign: "center" });
  }
}

function arrow(points, color, options = {}) {
  const [x, y] = points[0];
  items.push({
    type: "arrow",
    x,
    y,
    points: points.map(([px, py]) => [px - x, py - y]),
    strokeColor: color,
    strokeStyle: options.dashed ? "dashed" : "solid",
    startArrowhead: options.both ? "arrow" : null,
    endArrowhead: "arrow",
  });
}

function step(n, x, y, label, color = C.white) {
  items.push({
    type: "ellipse",
    x,
    y: y - 3,
    width: 28,
    height: 28,
    strokeColor: C.orange,
    backgroundColor: FILL.orange,
    fillStyle: "solid",
  });
  // Not a label: Excalidraw would stretch the small circle around it.
  text(x + 14, y + 2, String(n), C.orange, 14, { textAlign: "center" });
  text(x + 36, y, label, color);
}

text(20, 10, "System Design: VoidCode (code judge + AI mentor)", C.blue, 34);

box(20, 80, 390, 240, C.blue, "", { fill: FILL.blue });
text(40, 95, "* Functional Requirements", C.blue, 20);
[
  "solve problems in the browser",
  "4 languages: Python, JS, Java, C++",
  "verdict + result of every test",
  "AI mentor: hints, never the answer",
  "email OTP + Google login",
].forEach((line, i) => {
  text(40, 135 + i * 35, `- ${line}`);
  text(375, 135 + i * 35, "✓", C.green);
});

box(440, 80, 350, 240, C.grey, "", { dashed: true });
text(460, 95, "+ Non-functional", C.grey, 20);
[
  "untrusted code runs in a sandbox",
  "slow judging never blocks the site",
  "hidden tests stay on the server",
  "limits per user (runs, AI calls)",
  "bring your own API key",
].forEach((line, i) => text(460, 135 + i * 35, `+ ${line}`, C.grey));

box(840, 80, 330, 100, C.red, "Sign-in helpers", {
  fill: FILL.red,
  lines: "Google OAuth\nGmail (or codes in the terminal)",
});
arrow(
  [
    [880, 470],
    [880, 185],
  ],
  C.red,
  { dashed: true },
);

box(30, 480, 280, 290, C.white, "Browser", {
  size: 26,
  lines:
    "Monaco editor\nchat with Keen\nvoice call\nWatch mode\n\ncode + chat are kept\nin localStorage",
});

box(640, 470, 360, 300, C.blue, "Next.js App", {
  fill: FILL.blue,
  size: 28,
  lines:
    "/api/auth  (JWT cookies)\n/api/problems  (admin to edit)\n/api/submissions\n/api/mentor\n\nlogin check + rate limit\nbefore anything expensive",
});

step(1, 322, 487, "POST /api/submissions");
arrow(
  [
    [315, 525],
    [635, 525],
  ],
  C.white,
);
step(4, 322, 557, "poll the result, every 1 s", C.grey);
arrow(
  [
    [315, 595],
    [635, 595],
  ],
  C.grey,
  { dashed: true },
);
step(8, 322, 627, "POST /api/mentor", C.purple);
arrow(
  [
    [315, 665],
    [635, 665],
  ],
  C.purple,
);
step(9, 322, 697, "reply streamed, live", C.purple);
arrow(
  [
    [635, 735],
    [315, 735],
  ],
  C.purple,
);

box(1330, 520, 300, 170, C.white, "PostgreSQL", {
  size: 24,
  lines: "users, problems, test cases\nsubmissions + verdicts\nrate limit counters\n(Prisma)",
});
step(2, 1040, 552, "INSERT: status QUEUED");
arrow(
  [
    [1005, 595],
    [1325, 595],
  ],
  C.white,
  { both: true },
);

box(700, 920, 260, 100, C.orange, "RabbitMQ Queue", { fill: FILL.orange, size: 24 });
step(3, 835, 830, "publish { submissionId }", C.orange);
arrow(
  [
    [820, 775],
    [820, 915],
  ],
  C.orange,
);

box(1200, 880, 400, 180, C.green, "Judge Worker", {
  fill: FILL.green,
  size: 26,
  lines:
    "own process, not part of the site\n1. status RUNNING\n2. compile once\n3. run test by test, stop at first fail",
});
step(5, 985, 930, "consume, then ACK", C.orange);
arrow(
  [
    [965, 970],
    [1195, 970],
  ],
  C.orange,
);
text(1190, 770, "code + all tests", C.green);
arrow(
  [
    [1370, 695],
    [1370, 875],
  ],
  C.green,
);
step(7, 1550, 770, "COMPLETED + verdict + details", C.green);
arrow(
  [
    [1530, 875],
    [1530, 695],
  ],
  C.green,
);

box(1760, 800, 440, 340, C.purple, "", { dashed: true });
text(1780, 815, "Docker sandbox (new container per test)", C.purple, 18);
box(1785, 860, 185, 60, C.purple, "Python 3.12", { size: 18 });
box(1990, 860, 185, 60, C.purple, "Node 22", { size: 18 });
box(1785, 935, 185, 60, C.purple, "Java 21", { size: 18 });
box(1990, 935, 185, 60, C.purple, "C++17", { size: 18 });
text(
  1785,
  1015,
  "no network, read-only files\n1 CPU, memory + process limits\nno extra Linux rights\ntime limit, 1 MB output limit",
  C.grey,
);
step(6, 1620, 930, "docker run", C.purple);
arrow(
  [
    [1605, 970],
    [1755, 970],
  ],
  C.purple,
  { both: true },
);

box(1330, 80, 560, 300, C.purple, "", { dashed: true });
text(1350, 95, "Keen, the mentor (src/agent)", C.purple, 20);
box(1355, 140, 245, 90, C.purple, "Prompt + rules\n(hint ladder)", { size: 16 });
box(1620, 140, 245, 90, C.purple, "Tools: point at a line,\nghost line, run tests", { size: 16 });
box(1355, 260, 245, 90, C.purple, "Modes: chat, nudge,\nwatch, result", { size: 16 });
box(1620, 260, 245, 90, C.purple, "Guard: removes\nlong code blocks", { size: 16 });
arrow(
  [
    [960, 465],
    [960, 300],
    [1325, 300],
  ],
  C.purple,
  { both: true },
);
text(985, 230, "code + chat + last run\n(+ private notes per problem)", C.purple);
arrow(
  [
    [1480, 515],
    [1480, 385],
  ],
  C.grey,
  { dashed: true },
);
text(1495, 420, "memory: last run + history\n(hidden test data is never included)", C.grey);

box(1990, 150, 210, 150, C.orange, "Claude API", {
  fill: FILL.orange,
  size: 24,
  lines: "your own key\nSonnet: answers\nHaiku: quick checks",
});
arrow(
  [
    [1895, 225],
    [1985, 225],
  ],
  C.orange,
  { both: true },
);

box(30, 920, 330, 120, C.grey, "LiveKit voice (optional)", {
  dashed: true,
  size: 20,
  lines: "only ears and mouth: STT + TTS\nthe thinking stays in /api/mentor",
});
step(10, 185, 830, "HD voice call (admins)", C.grey);
arrow(
  [
    [170, 775],
    [170, 915],
  ],
  C.grey,
  { dashed: true, both: true },
);

// Excalidraw itself turns the list above into a real drawing, so the file stays editable.
const CDN = "https://cdn.jsdelivr.net/npm";
const DIST = `${CDN}/@excalidraw/excalidraw@0.17.6/dist`;

const page = `(async () => {
  window.EXCALIDRAW_ASSET_PATH = "${DIST}/";
  const load = (src) => new Promise((done, fail) => {
    document.head.append(Object.assign(document.createElement("script"), { src, onload: done, onerror: () => fail(src) }));
  });
  await load("${CDN}/react@18.3.1/umd/react.production.min.js");
  await load("${CDN}/react-dom@18.3.1/umd/react-dom.production.min.js");
  await load("${DIST}/excalidraw.production.min.js");

  // The handwriting font has to be there first: Excalidraw measures the text with it.
  const font = await new FontFace("Virgil", "url(${DIST}/excalidraw-assets/Virgil.woff2)").load();
  document.fonts.add(font);

  const X = window.ExcalidrawLib;
  const elements = X.convertToExcalidrawElements(${JSON.stringify(items)});
  const appState = { viewBackgroundColor: "#121212", exportBackground: true };
  const blob = await X.exportToBlob({
    elements, appState, files: null, exportPadding: 30,
    getDimensions: (w, h) => ({ width: w * 1.5, height: h * 1.5, scale: 1.5 }),
  });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let png = "";
  for (const byte of bytes) png += String.fromCharCode(byte);
  window.__out = { json: X.serializeAsJSON(elements, appState, {}, "local"), png: btoa(png) };
})().catch((error) => { window.__out = { error: String(error?.stack ?? error) }; }); 0`;

const chrome = await openChrome();
await chrome.evaluate(page);
let out = null;
for (let i = 0; i < 100 && !out; i++) {
  await new Promise((r) => setTimeout(r, 500));
  out = JSON.parse((await chrome.evaluate("JSON.stringify(window.__out ?? null)")) ?? "null");
}
await chrome.close();
if (!out || out.error) throw new Error(out?.error ?? "Excalidraw did not load in time");

fs.writeFileSync("docs/architecture.excalidraw", out.json);
fs.writeFileSync("docs/architecture.png", Buffer.from(out.png, "base64"));
console.log("Wrote docs/architecture.excalidraw and docs/architecture.png");
