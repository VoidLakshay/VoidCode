// Renders Keen into the images the site uses. Needs Chrome (set CHROME_PATH if it is elsewhere).
//   node scripts/meerkat3d/render.mjs wake    asleep -> standing, public/keen/{asleep,wake,stand}.webp
//   node scripts/meerkat3d/render.mjs look    head follows the mouse, public/keen/look.webp
//   node scripts/meerkat3d/render.mjs brand   chat avatar and tab icons
// Frame counts and sizes must match src/components/keenGl.ts.
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { openRenderer } from "./gpu.mjs";
import { STAND, look, wakePose } from "./poses.mjs";

const W = 468;
const H = 600;
const VIEW = [0.24, 1.17, 2.46];
// Many small frames: they are only seen in motion. The two still poses are kept at full size.
const WAKE = 80;
const WAKE_COLS = 10;
const SMALL = { w: 256, h: 328 };
const YAWS = 17;
const PITCHES = 5;
// Only the head moves while he looks around, so those frames hold just this part of the picture.
const HEAD = { x: 24, y: 0, w: 300, h: 280 };

const what = process.argv[2];
mkdirSync("public/keen", { recursive: true });
const r = await openRenderer();

async function sheet(poses, file, cols, box, full = { w: W, h: H }) {
  const tiles = [];
  for (const [i, pose] of poses.entries()) {
    const region = { ...box, y: full.h - box.y - box.h };
    const raw = await r.render({ full, region, spp: 4, pose, view: VIEW });
    const input = await sharp(raw, { raw: { width: box.w, height: box.h, channels: 4 } })
      .png()
      .toBuffer();
    tiles.push({ input, left: (i % cols) * box.w, top: Math.floor(i / cols) * box.h });
  }
  const height = Math.ceil(poses.length / cols) * box.h;
  const info = await sharp({
    create: { width: cols * box.w, height, channels: 4, background: "#00000000" },
  })
    .composite(tiles)
    .webp({ quality: 72, alphaQuality: 80, effort: 4 })
    .toFile(`public/keen/${file}.webp`);
  console.log(file, poses.length, "frames", Math.round(info.size / 1024), "KB");
}

if (what === "wake") {
  const poses = Array.from({ length: WAKE }, (_, i) => wakePose(i / (WAKE - 1)));
  await sheet([poses[0]], "asleep", 1, { x: 0, y: 0, w: W, h: H });
  await sheet([poses[WAKE - 1]], "stand", 1, { x: 0, y: 0, w: W, h: H });
  await sheet(poses, "wake", WAKE_COLS, { x: 0, y: 0, ...SMALL }, SMALL);
}
if (what === "look") {
  const poses = [];
  for (let p = 0; p < PITCHES; p++)
    for (let y = 0; y < YAWS; y++)
      poses.push(look(STAND, (y / (YAWS - 1) - 0.5) * 1.5, (p / (PITCHES - 1) - 0.5) * 0.56));
  await sheet(poses, "look", YAWS, HEAD);
}
if (what === "brand") {
  // Straight at the viewer: two eye patches and a nose still read as a meerkat at 40px.
  const S = 384;
  const pose = { ...STAND, yaw: 0, pitch: 0 };
  const raw = await r.render({ w: S, h: S, spp: 5, pose, view: [-0.03, 2.06, 0.66], detail: 0.6 });
  const face = await sharp(raw, { raw: { width: S, height: S, channels: 4 } })
    .modulate({ brightness: 1.14, saturation: 1.25 })
    .png()
    .toBuffer();
  // Drawn at each exact size so the browser never rescales. Only the face is sharpened:
  // sharpening the tile leaves a pale line round its edge.
  const brand = async (size, corner) => {
    const tile = (fill) =>
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#047857"/></linearGradient></defs><rect width="${size}" height="${size}" rx="${size * corner}" fill="${fill}"/></svg>`,
      );
    const small = await sharp(face)
      .resize(size, size, { kernel: "lanczos3" })
      .sharpen({ sigma: 0.6 })
      .png()
      .toBuffer();
    const flat = await sharp(tile("url(#g)"))
      .composite([{ input: small }])
      .png()
      .toBuffer();
    return sharp(flat).composite([{ input: tile("#fff"), blend: "dest-in" }]);
  };
  for (const x of [1, 2]) {
    await (await brand(34 * x, 0.5)).webp({ quality: 95 }).toFile(`public/keen/avatar@${x}x.webp`);
  }
  await (await brand(96, 0.24)).png().toFile("src/app/icon.png");
  await (await brand(180, 0)).png().toFile("src/app/apple-icon.png");
  console.log("brand written");
}
await r.close();
