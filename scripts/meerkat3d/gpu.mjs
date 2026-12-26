// Runs the shader in headless Chrome (WebGL2) and returns raw RGBA frames.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

export async function openChrome(url = "about:blank", extra = []) {
  const dir = mkdtempSync(join(tmpdir(), "keen-chrome-"));
  const proc = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${dir}`,
      "--no-first-run",
      "--ignore-gpu-blocklist",
      "--use-angle=d3d11",
      ...extra,
      url,
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const port = await new Promise((res, rej) => {
    let s = "";
    proc.stderr.on("data", (d) => {
      s += d;
      const m = s.match(/127\.0\.0\.1:(\d+)/);
      if (m) res(m[1]);
    });
    proc.on("exit", () => rej(new Error("chrome exited: " + s)));
  });
  let page;
  for (let i = 0; i < 40 && !page; i++) {
    page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(
      (t) => t.type === "page",
    );
    if (!page) await new Promise((r) => setTimeout(r, 100));
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const w = wait.get(m.id);
      wait.delete(m.id);
      m.error ? w.rej(new Error(m.error.message)) : w.res(m.result);
    }
  };
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      wait.set(++id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails)
      throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return {
    send,
    evaluate,
    close: async () => {
      await send("Browser.close").catch(() => {});
      ws.close();
    },
  };
}

function pageSetup(frag) {
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  const T = 256;
  cv.width = cv.height = T;
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const pr = gl.createProgram();
  gl.attachShader(
    pr,
    sh(
      gl.VERTEX_SHADER,
      "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}",
    ),
  );
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const U = (n) => gl.getUniformLocation(pr, n);
  gl.viewport(0, 0, T, T);
  window.gpuName = (() => {
    const e = gl.getExtension("WEBGL_debug_renderer_info");
    return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?";
  })();
  window.renderFrame = async (o) => {
    const { full, spp, pose, view, detail } = o,
      // region of the full picture to render, measured from its bottom left
      { x: rx, y: ry, w, h } = o.region ?? { x: 0, y: 0, w: o.w, h: o.h },
      acc = new Float32Array(w * h * 4),
      buf = new Uint8Array(T * T * 4);
    gl.uniform2f(U("uRes"), full?.w ?? w, full?.h ?? h);
    gl.uniform3fv(U("uJ"), pose.joints.flat());
    gl.uniform1f(U("uDetail"), detail);
    gl.uniform3fv(U("uFrontA"), pose.frontA);
    gl.uniform3fv(U("uFrontB"), pose.frontB);
    gl.uniform1f(U("uBlink"), pose.blink);
    const [cy, sy, cp, sp, cr, sr] = [
      Math.cos(pose.yaw),
      Math.sin(pose.yaw),
      Math.cos(pose.pitch),
      Math.sin(pose.pitch),
      Math.cos(pose.roll),
      Math.sin(pose.roll),
    ];
    const mul = (a, b) =>
      a.map((r, i) => b[0].map((_, j) => r.reduce((s, v, k) => s + v * b[k][j], 0)));
    const M = mul(
      mul(
        [
          [cy, 0, sy],
          [0, 1, 0],
          [-sy, 0, cy],
        ],
        [
          [1, 0, 0],
          [0, cp, -sp],
          [0, sp, cp],
        ],
      ),
      [
        [cr, -sr, 0],
        [sr, cr, 0],
        [0, 0, 1],
      ],
    );
    gl.uniformMatrix3fv(U("uHead"), true, M.flat());
    for (let s = 0; s < spp; s++) {
      const jx = ((s * 0.7548776662) % 1) - 0.5,
        jy = ((s * 0.569840291) % 1) - 0.5;
      gl.uniform2f(U("uJit"), jx, jy);
      gl.uniform4f(U("uView"), view[0], view[1], view[2], s + 1);
      for (let y = 0; y < h; y += T)
        for (let x = 0; x < w; x += T) {
          gl.uniform2f(U("uTile"), rx + x, ry + y);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.readPixels(0, 0, T, T, gl.RGBA, gl.UNSIGNED_BYTE, buf);
          const mx = Math.min(T, w - x),
            my = Math.min(T, h - y);
          for (let j = 0; j < my; j++)
            for (let i = 0; i < mx; i++) {
              const a = ((y + j) * w + x + i) * 4,
                b = (j * T + i) * 4;
              for (let c = 0; c < 4; c++) acc[a + c] += buf[b + c];
            }
        }
    }
    // un-premultiply, flip to top-down
    const out = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const a = (y * w + x) * 4,
          b = ((h - 1 - y) * w + x) * 4,
          al = acc[a + 3];
        if (al > 0)
          for (let c = 0; c < 3; c++)
            out[b + c] = Math.min(255, Math.round((acc[a + c] / al) * 255));
        out[b + 3] = Math.round(al / spp);
      }
    let s = "";
    for (let i = 0; i < out.length; i += 32768)
      s += String.fromCharCode(...out.subarray(i, i + 32768));
    return btoa(s);
  };
  return window.gpuName;
}

export async function openRenderer() {
  const c = await openChrome();
  const frag = readFileSync(new URL("./meerkat.frag", import.meta.url), "utf8").replace(
    /\r\n/g,
    "\n",
  );
  const gpu = await c.evaluate(`(${pageSetup})(${JSON.stringify(frag)})`);
  return {
    gpu,
    render: async (o) =>
      Buffer.from(
        await c.evaluate(`renderFrame(${JSON.stringify({ spp: 8, detail: 1, ...o })})`),
        "base64",
      ),
    close: c.close,
  };
}
