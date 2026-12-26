// Quick look:  node scripts/meerkat3d/preview.mjs <out.png> [height] [spp]
import sharp from "sharp";
import { openRenderer } from "./gpu.mjs";
import { STAND, SLEEP, ALERT, SIT, look, wakePose } from "./poses.mjs";
const [out, H = "700", spp = "6", which = "stand,sleep"] = process.argv.slice(2);
const r = await openRenderer();
console.log(r.gpu);
const all = {
  stand: STAND,
  sleep: SLEEP,
  alert: ALERT,
  sit: SIT,
  face: STAND,
  left: look(STAND, -0.75, 0),
  right: look(STAND, 0.75, 0.25),
  w1: wakePose(0.17),
  w2: wakePose(0.5),
  w3: wakePose(0.85),
};
const h = +H,
  w = Math.round(h * 0.8),
  tiles = [];
for (const k of which.split(",")) {
  const t0 = Date.now();
  const view = k === "face" ? [-0.03, 2.05, 0.95] : [0.08, 1.2, 2.62];
  const raw = await r.render({ w, h, spp: +spp, pose: all[k], view });
  tiles.push(
    await sharp(raw, { raw: { width: w, height: h, channels: 4 } })
      .png()
      .toBuffer(),
  );
  console.log(k, Date.now() - t0, "ms");
}
await r.close();
await sharp({ create: { width: w * tiles.length, height: h, channels: 4, background: "#0b1a17" } })
  .composite(tiles.map((input, i) => ({ input, left: i * w, top: 0 })))
  .png()
  .toFile(out);
