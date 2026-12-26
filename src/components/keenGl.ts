// Draws Keen's frames with WebGL. Every frame is uploaded to the GPU once, so moving him costs
// next to nothing, and mipmaps keep the fur clean at small sizes.
// Frame layout must match scripts/meerkat3d/render.mjs.
const W = 468;
const H = 600;
const STILL = { frames: 1, cols: 1, w: W, h: H }; // asleep and standing, sharp
const WAKE = { frames: 80, cols: 10, w: 256, h: 328 }; // getting up, small: only seen moving
const YAWS = 17;
const PITCHES = 5;
const LOOK = { frames: YAWS * PITCHES, cols: YAWS, w: 300, h: 280 };
const HEAD = { x: 24, y: 0 }; // where the look frames sit in the full picture

const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1. - p.y);
  gl_Position = vec4(p * 2. - 1., 0, 1);
}`;

// Between two head poses a plain cross-fade shows two noses. So the shader first finds which point
// of the head each pixel shows, then looks up where that same point sits in the four nearest
// frames, and only then blends them. Camera, head shape and angles come from meerkat3d
// (meerkat.frag, poses.mjs and render.mjs).
const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray wake, look, asleep, stand;
uniform float up, yaw, pitch;
in vec2 uv;
out vec4 color;

const vec2 PICTURE = vec2(${W}, ${H}), BOX = vec2(${LOOK.w}, ${LOOK.h}), CORNER = vec2(${HEAD.x}, ${HEAD.y});
const float UNIT = 2.46 / ${H}.; // world size of one pixel
const vec3 EYE = vec3(.24, 1.72, 9), HEAD = vec3(-.0285, 2.08, .0639);
const float FAR = 9.017;
const vec3 FW = vec3(0, -.06100, -.99814), UP = vec3(0, .99814, -.06100);

mat3 turned(float y, float p) {
  y = y * .75 - .08; p = p * .28 + .02;
  float cy = cos(y), sy = sin(y), cp = cos(p), sp = sin(p);
  return mat3(cy, 0, -sy, sy * sp, cp, cy * sp, sy * cp, -sp, cy * cp);
}
float join(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float egg(vec3 p, vec3 r) {
  float a = length(p / r), b = length(p / (r * r));
  return a * (a - 1.) / max(b, 1e-4);
}
float shape(vec3 h) {
  vec3 m = vec3(abs(h.x), h.yz);
  float d = egg(h - vec3(0, .02, -.01), vec3(.222, .19, .235));
  d = join(d, egg(m - vec3(.085, -.065, .03), vec3(.125, .115, .165)), .09);
  vec3 a = h - vec3(0, -.04, .13), b = vec3(0, -.048, .245);
  float t = clamp(dot(a, b) / dot(b, b), 0., 1.);
  d = join(d, length(a - b * t) - mix(.112, .047, t), .1);
  d = min(d, egg(h - vec3(0, -.074, .42), vec3(.042, .034, .03)));
  return min(d, egg(m - vec3(.243, .012, -.03), vec3(.036, .082, .064))) - .008;
}
// Where a world point lands in the head picture, 0 .. 1.
vec2 place(vec3 p) {
  vec3 v = p - EYE;
  vec2 at = vec2(v.x, dot(v, UP)) / dot(v, FW) * FAR / UNIT;
  return (vec2(at.x, -at.y) + PICTURE * .5 - CORNER) / BOX;
}

vec4 rising(float i) {
  if (i < .5) return texture(asleep, vec3(uv, 0));
  if (i > ${WAKE.frames - 1}. - .5) return texture(stand, vec3(uv, 0));
  return texture(wake, vec3(uv, i));
}

void main() {
  float at = up * ${WAKE.frames - 1}.;
  float i = min(floor(at), ${WAKE.frames - 2}.);
  color = mix(rising(i), rising(i + 1.), at - i);

  vec2 head = (uv * PICTURE - CORNER) / BOX;
  vec2 dx = dFdx(head), dy = dFdy(head);
  if (up < .999 || any(lessThan(head, vec2(0))) || any(greaterThan(head, vec2(1)))) return;

  // Walk along the view ray to the head, or to where it passes closest (fur tips, whiskers).
  vec2 s = (uv - .5) * PICTURE * UNIT;
  vec3 ray = normalize(FW * FAR + vec3(s.x, 0, 0) - UP * s.y);
  mat3 now = turned(yaw, pitch);
  vec3 o = (EYE - HEAD) * now, r = ray * now;
  float t = 8.4, near = 1e3, best = t;
  for (int n = 0; n < 18 && t < 9.6; n++) {
    float d = shape(o + r * t);
    if (d < near) { near = d; best = t; }
    if (d < .002) break;
    t += max(d, .012);
  }
  vec3 h = o + r * best, world = EYE + ray * best;
  // The neck and shoulders stay where they are.
  float moves = max(1. - smoothstep(0., .12, near), smoothstep(-.3, -.15, h.y));

  float c = (yaw * .5 + .5) * ${YAWS - 1}., q = (pitch * .5 + .5) * ${PITCHES - 1}.;
  float c0 = min(floor(c), ${YAWS - 2}.), q0 = min(floor(q), ${PITCHES - 2}.);
  color = vec4(0);
  for (int n = 0; n < 4; n++) {
    float x = c0 + float(n & 1), y = q0 + float(n >> 1);
    mat3 then = turned(x / ${(YAWS - 1) / 2}. - 1., y / ${(PITCHES - 1) / 2}. - 1.);
    vec2 from = place(mix(world, HEAD + then * h, moves));
    color += textureGrad(look, vec3(from, y * ${YAWS}. + x), dx, dy)
      * (1. - abs(c - x)) * (1. - abs(q - y));
  }
}`;

export interface KeenPainter {
  /** up: 0 asleep, 1 standing. yaw and pitch: -1 .. 1, used while standing. */
  draw(up: number, yaw: number, pitch: number): void;
  resize(width: number, height: number): void;
  destroy(): void;
}

/** Loads the frames without blocking the page. Null when WebGL2 is missing or it was cancelled. */
export async function createKeenPainter(
  canvas: HTMLCanvasElement,
  cancelled: () => boolean,
): Promise<KeenPainter | null> {
  const [wakeBlob, lookBlob, asleepBlob, standBlob] = await Promise.all(
    ["wake", "look", "asleep", "stand"].map(async (name) => {
      const src = `/keen/${name}.webp`;
      const response = await fetch(src);
      if (!response.ok) throw new Error(`${src}: ${response.status}`);
      return response.blob();
    }),
  );
  if (cancelled()) return null;
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  // Compiling takes a while; asking for the result too early would freeze the page.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
    if (cancelled() || gl.isContextLost()) return null;
    await new Promise(requestAnimationFrame);
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const textures: WebGLTexture[] = [];
  async function upload(unit: number, blob: Blob, { frames, cols, w, h }: typeof WAKE) {
    const texture = gl!.createTexture();
    textures.push(texture);
    const bind = () => {
      gl!.activeTexture(gl!.TEXTURE0 + unit);
      gl!.bindTexture(gl!.TEXTURE_2D_ARRAY, texture);
    };
    bind();
    gl!.texStorage3D(gl!.TEXTURE_2D_ARRAY, 4, gl!.RGBA8, w, h, frames);
    const set = (name: number, value: number) =>
      gl!.texParameteri(gl!.TEXTURE_2D_ARRAY, name, value);
    set(gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    set(gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    set(gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);

    const sheet = await createImageBitmap(blob, { premultiplyAlpha: "premultiply" });
    for (let i = 0; i < frames && !cancelled(); i++) {
      const frame = await createImageBitmap(sheet, (i % cols) * w, Math.floor(i / cols) * h, w, h);
      bind();
      gl!.texSubImage3D(
        gl!.TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        i,
        w,
        h,
        1,
        gl!.RGBA,
        gl!.UNSIGNED_BYTE,
        frame,
      );
      frame.close();
      // A few frames per screen refresh, so loading never drops one.
      if (i % 4 === 3) await new Promise(requestAnimationFrame);
    }
    sheet.close();
    bind();
    gl!.generateMipmap(gl!.TEXTURE_2D_ARRAY);
  }

  await upload(0, wakeBlob, WAKE);
  await upload(1, lookBlob, LOOK);
  await upload(2, asleepBlob, STILL);
  await upload(3, standBlob, STILL);

  const destroy = () => {
    textures.forEach((texture) => gl.deleteTexture(texture));
    gl.deleteProgram(program);
  };
  if (cancelled()) {
    destroy();
    return null;
  }

  gl.useProgram(program);
  ["wake", "look", "asleep", "stand"].forEach((name, unit) =>
    gl.uniform1i(gl.getUniformLocation(program, name), unit),
  );
  const [up, yaw, pitch] = ["up", "yaw", "pitch"].map((n) => gl.getUniformLocation(program, n));

  // Draw once unseen and let the GPU finish everything now, not during his first move.
  gl.uniform1f(up, 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const done = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (done && gl.getSyncParameter(done, gl.SYNC_STATUS) !== gl.SIGNALED) {
    if (cancelled() || gl.isContextLost()) break;
    await new Promise(requestAnimationFrame);
  }
  gl.deleteSync(done);
  if (cancelled()) {
    destroy();
    return null;
  }

  return {
    draw(u, y, p) {
      gl.uniform1f(up, u);
      gl.uniform1f(yaw, y);
      gl.uniform1f(pitch, p);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize(width, height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    },
    destroy,
  };
}
