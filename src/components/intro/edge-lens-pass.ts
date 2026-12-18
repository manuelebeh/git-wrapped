// Full-screen lens. The starfield and the solids keep drawing in the page (a
// covered canvas still paints); each frame is copied here and the shader
// stretches only the rim. Formulas match src/lib/design/edge-lens.ts.

import {
  type LensParams,
  lensForCard,
  lensForSpeed,
  maskPower,
} from "@/lib/design/edge-lens";
import { introSpeed } from "@/lib/design/warp";
import { introDecor } from "./intro-frames";

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uSafeZone;
uniform float uPower;
uniform float uDistortion;
uniform float uChroma;
uniform float uBlur;
uniform float uRadius;
uniform vec3 uBackground;
varying vec2 vUv;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float edgeMask(vec2 uv) {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 halfScreen = vec2(aspect, 1.0) * 0.5;
  float safe = sdRoundBox(p, halfScreen * uSafeZone, uRadius);
  if (safe <= 0.0) return 0.0;
  float screen = sdRoundBox(p, halfScreen, uRadius);
  float span = max(safe - screen, 0.0001);
  float t = clamp(safe / span, 0.0, 1.0);
  return pow(t, uPower);
}

vec2 warp(vec2 uv, float amount, float m) {
  float k = 1.0 - amount * m * m;
  return 0.5 + (uv - 0.5) * k;
}

vec3 sampleScene(vec2 uv) {
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return uBackground;
  return texture2D(uScene, uv).rgb;
}

void main() {
  float m = edgeMask(vUv);
  if (m <= 0.0008) {
    gl_FragColor = vec4(sampleScene(vUv), 1.0);
    return;
  }
  vec2 dir = normalize(vUv - 0.5);
  vec3 col = vec3(0.0);
  vec3 wsum = vec3(0.0);
  const int N = 10;
  for (int i = 0; i < N; i++) {
    float t = float(i) / float(N - 1);
    float amount = clamp(uDistortion + (t - 0.5) * uChroma, 0.0, 0.85);
    vec2 suv = warp(vUv, amount, m) - dir * (t * uBlur * m * m);
    vec3 rgb = sampleScene(suv);
    vec3 w = vec3(
      smoothstep(0.0, 0.55, 1.0 - t),
      1.0 - abs(t - 0.5) * 2.0,
      smoothstep(0.45, 1.0, t)
    );
    w *= w;
    col += rgb * w;
    wsum += w;
  }
  col /= max(wsum, vec3(0.0001));
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  // Glow only on the outer rim, so the safe-zone boundary stays invisible.
  float glow = smoothstep(0.62, 1.0, m);
  col = mix(vec3(luma), col, 1.0 + 0.7 * glow);
  col *= mix(1.0, 1.08, glow);
  gl_FragColor = vec4(col, 1.0);
}
`;

interface Rgba {
  css: string;
  rgb: [number, number, number];
}

interface Palette {
  ground: Rgba;
  key: string;
  ramps: string[];
}

export function mountEdgeLens(source: HTMLElement, output: HTMLCanvasElement) {
  const lens = initLens(output);
  if (!lens) return () => {};
  const { gl: gpu, shader, texture, uniform } = lens;

  const capture = document.createElement("canvas");
  const ctx = capture.getContext("2d", { alpha: false });
  if (!ctx) {
    output.hidden = true;
    return () => {};
  }

  const palette = readPalette(source);
  let orb: HTMLCanvasElement | null = null;
  let orbKey = "";
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;

  function resize() {
    const nextW = source.clientWidth;
    const nextH = source.clientHeight;
    if (nextW < 2 || nextH < 2) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (nextW * dpr > 4096) dpr = 4096 / nextW;
    if (nextH * dpr > 4096) dpr = Math.min(dpr, 4096 / nextH);
    cssW = nextW;
    cssH = nextH;
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    capture.width = w;
    capture.height = h;
    output.width = w;
    output.height = h;
    gpu.viewport(0, 0, w, h);
  }

  function draw(elapsed: number) {
    if (cssW < 2) resize();
    if (cssW < 2 || !ctx) return;
    const params = lensForSpeed(introSpeed(elapsed));
    const decor = introDecor(elapsed);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = palette.ground.css;
    ctx.fillRect(0, 0, cssW, cssH);
    blit(ctx, source, "stars", cssW, cssH);
    paintFlash(ctx, cssW, cssH, palette, decor.flashOpacity);
    paintRibbons(ctx, cssW, cssH, palette, decor.ribbons);
    blit(ctx, source, "solids", cssW, cssH);
    const key = `${Math.round(cssW)}x${Math.round(cssH)}:${palette.ramps.join(",")}`;
    if (!orb || orbKey !== key) {
      orb = makeOrb(cssW, cssH, palette);
      orbKey = key;
    }
    paintOrb(ctx, cssW, cssH, decor, orb);

    bindProgram(gpu, shader);
    applyLens(
      gpu,
      uniform,
      params,
      output.width,
      output.height,
      palette.ground,
    );
    gpu.activeTexture(gpu.TEXTURE0);
    gpu.bindTexture(gpu.TEXTURE_2D, texture);
    gpu.texImage2D(
      gpu.TEXTURE_2D,
      0,
      gpu.RGBA,
      gpu.RGBA,
      gpu.UNSIGNED_BYTE,
      capture,
    );
    gpu.drawArrays(gpu.TRIANGLES, 0, 6);
  }

  resize();
  const start = performance.now();
  draw(0);
  let frame = 0;
  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (!document.hidden) draw(now - start);
  };
  frame = requestAnimationFrame(loop);
  const observer = new ResizeObserver(resize);
  observer.observe(source);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    lens.dispose();
  };
}

type LensUniforms = Record<string, WebGLUniformLocation | null>;

interface LensGL {
  gl: WebGLRenderingContext;
  shader: WebGLProgram;
  texture: WebGLTexture | null;
  uniform: LensUniforms;
  dispose: () => void;
}

/**
 * The lens program, its quad and its texture on `output`; null (and hidden) without WebGL.
 * With `release`, dispose also gives the context back to the browser (browsers keep about 16
 * live contexts and drop the oldest past that): only for a canvas that is thrown away with it,
 * since a lost context cannot be taken again on the same canvas.
 */
function initLens(
  output: HTMLCanvasElement,
  { release = false }: { release?: boolean } = {},
): LensGL | null {
  const gl =
    output.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    }) ??
    output.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
  if (!gl) {
    output.hidden = true;
    return null;
  }
  const program = link(gl, VERT, FRAG);
  if (!program) {
    output.hidden = true;
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  );
  const pos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  bindProgram(gl, program);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const uniform: LensUniforms = {
    resolution: gl.getUniformLocation(program, "uResolution"),
    safeZone: gl.getUniformLocation(program, "uSafeZone"),
    power: gl.getUniformLocation(program, "uPower"),
    distortion: gl.getUniformLocation(program, "uDistortion"),
    chroma: gl.getUniformLocation(program, "uChroma"),
    blur: gl.getUniformLocation(program, "uBlur"),
    radius: gl.getUniformLocation(program, "uRadius"),
    background: gl.getUniformLocation(program, "uBackground"),
  };

  return {
    gl,
    shader: program,
    texture,
    uniform,
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      if (release) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

/** Where the preview rests, and how strong the rim is while the pointer is on it. */
const CARD_REST = 0.55;

/**
 * The lens on a still image (the share card's preview): the image is drawn "cover" into the
 * output and the rim stretches like in the opening sequence. The rim is strongest when the
 * image arrives (each time its `src` changes and the new picture loads) and while the pointer is
 * on `host`, and eases down to a rest otherwise. Frames run only while it moves. `output` must be
 * a canvas made for this mount: the returned function stops it and releases its WebGL context.
 */
export function mountImageLens(
  image: HTMLImageElement,
  output: HTMLCanvasElement,
  host: HTMLElement,
  reduced: boolean,
) {
  const lens = initLens(output, { release: true });
  if (!lens) return () => {};
  const { gl: gpu, shader, texture, uniform } = lens;
  const capture = document.createElement("canvas");
  const ctx = capture.getContext("2d", { alpha: false });
  if (!ctx) {
    output.hidden = true;
    lens.dispose();
    return () => {};
  }
  const palette = readPalette(host);
  let intensity = reduced ? CARD_REST : 1;
  let target = CARD_REST;
  let frame = 0;
  let loaded = false;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(host.clientWidth * dpr));
    const h = Math.max(2, Math.round(host.clientHeight * dpr));
    if (capture.width !== w || capture.height !== h) {
      capture.width = w;
      capture.height = h;
      output.width = w;
      output.height = h;
      gpu.viewport(0, 0, w, h);
    }
  }

  function draw() {
    if (!ctx || !loaded || image.naturalWidth < 2) return;
    resize();
    const { width, height } = capture;
    ctx.fillStyle = palette.ground.css;
    ctx.fillRect(0, 0, width, height);
    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight,
    );
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);

    bindProgram(gpu, shader);
    applyLens(
      gpu,
      uniform,
      lensForCard(intensity),
      width,
      height,
      palette.ground,
    );
    gpu.activeTexture(gpu.TEXTURE0);
    gpu.bindTexture(gpu.TEXTURE_2D, texture);
    gpu.texImage2D(
      gpu.TEXTURE_2D,
      0,
      gpu.RGBA,
      gpu.RGBA,
      gpu.UNSIGNED_BYTE,
      capture,
    );
    gpu.drawArrays(gpu.TRIANGLES, 0, 6);
    output.dataset.ready = "true";
  }

  function step() {
    frame = 0;
    intensity += (target - intensity) * 0.08;
    if (Math.abs(target - intensity) < 0.004) intensity = target;
    draw();
    if (intensity !== target) frame = requestAnimationFrame(step);
  }

  function go(next: number) {
    target = reduced ? CARD_REST : next;
    if (!frame) frame = requestAnimationFrame(step);
  }

  const onLoad = () => {
    loaded = true;
    // A new picture arrives with the full rim, then eases to rest.
    intensity = reduced ? CARD_REST : 1;
    go(CARD_REST);
  };
  const onEnter = () => go(1);
  const onLeave = () => go(CARD_REST);
  if (image.complete && image.naturalWidth > 0) onLoad();
  image.addEventListener("load", onLoad);
  host.addEventListener("pointerenter", onEnter);
  host.addEventListener("pointerleave", onLeave);
  const observer = new ResizeObserver(() => draw());
  observer.observe(host);

  return () => {
    cancelAnimationFrame(frame);
    image.removeEventListener("load", onLoad);
    host.removeEventListener("pointerenter", onEnter);
    host.removeEventListener("pointerleave", onLeave);
    observer.disconnect();
    lens.dispose();
  };
}

function blit(
  ctx: CanvasRenderingContext2D,
  source: HTMLElement,
  layer: string,
  width: number,
  height: number,
) {
  const canvas = source.querySelector<HTMLCanvasElement>(
    `canvas[data-lens-layer="${layer}"]`,
  );
  if (!canvas || canvas.width < 2) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, 0, width, height);
}

function paintFlash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette,
  opacity: number,
) {
  if (opacity < 0.01) return;
  const cx = width / 2;
  const cy = height / 2;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
  g.addColorStop(0, "white");
  g.addColorStop(0.3, palette.key);
  g.addColorStop(0.7, "transparent");
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function paintRibbons(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: Palette,
  ribbons: { opacity: number; scaleX: number }[],
) {
  const vh = height / 100;
  ribbons.forEach((ribbon, i) => {
    if (ribbon.opacity < 0.01 || ribbon.scaleX < 0.001) return;
    const band = 0.9 * vh;
    const y = height / 2 + (i - 2) * 2.2 * vh;
    const w = width * ribbon.scaleX;
    ctx.save();
    ctx.globalAlpha = ribbon.opacity;
    ctx.fillStyle = palette.ramps[i] ?? palette.key;
    ctx.shadowColor = palette.key;
    ctx.shadowBlur = 40;
    ctx.fillRect((width - w) / 2, y - band / 2, w, band);
    ctx.restore();
  });
}

function paintOrb(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  decor: { orbOpacity: number; orbScale: number },
  sprite: HTMLCanvasElement,
) {
  if (decor.orbOpacity < 0.01) return;
  const draw = sprite.width * decor.orbScale;
  ctx.save();
  ctx.globalAlpha = decor.orbOpacity;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(
    sprite,
    width / 2 - draw / 2,
    height / 2 - draw / 2,
    draw,
    draw,
  );
  ctx.restore();
}

function makeOrb(width: number, height: number, palette: Palette) {
  const size = 70 * (Math.min(width, height) / 100);
  const pad = 120;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(size + pad * 2);
  canvas.height = canvas.width;
  const g = canvas.getContext("2d");
  if (!g) return canvas;
  const cx = canvas.width / 2;
  // ramp-2..6 stored in order, matching the CSS conic: 3, 5, 6, 4, 3.
  const order = [1, 3, 4, 2, 1].map(
    (index) => palette.ramps[index] ?? palette.key,
  );
  const grad = g.createConicGradient((200 * Math.PI) / 180, cx, cx);
  order.forEach((color, i) => {
    grad.addColorStop(i / (order.length - 1), color);
  });
  g.filter = "blur(90px)";
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cx, size / 2, 0, Math.PI * 2);
  g.fill();
  return canvas;
}

function applyLens(
  gl: WebGLRenderingContext,
  uniform: Record<string, WebGLUniformLocation | null>,
  lens: LensParams,
  width: number,
  height: number,
  ground: Rgba,
) {
  gl.uniform2f(uniform.resolution ?? null, width, height);
  gl.uniform1f(uniform.safeZone ?? null, lens.safeZone);
  gl.uniform1f(uniform.power ?? null, maskPower(lens.falloff));
  gl.uniform1f(uniform.distortion ?? null, lens.distortion);
  gl.uniform1f(uniform.chroma ?? null, lens.chroma);
  gl.uniform1f(uniform.blur ?? null, lens.blur);
  gl.uniform1f(uniform.radius ?? null, lens.radius);
  gl.uniform3f(
    uniform.background ?? null,
    ground.rgb[0],
    ground.rgb[1],
    ground.rgb[2],
  );
}

function readPalette(host: HTMLElement): Palette {
  const ground = colorOf(host, "--ground");
  return {
    ground,
    key: colorOf(host, "--key").css,
    ramps: [2, 3, 4, 5, 6].map((step) => colorOf(host, `--ramp-${step}`).css),
  };
}

function colorOf(host: HTMLElement, variable: string): Rgba {
  const probe = document.createElement("span");
  probe.style.cssText =
    "position:absolute;width:0;height:0;pointer-events:none;color:transparent";
  probe.style.color = `var(${variable})`;
  host.appendChild(probe);
  const css = getComputedStyle(probe).color;
  probe.remove();
  const match = css.match(/[\d.]+/g)?.map(Number) ?? [10, 11, 30];
  return {
    css,
    rgb: [(match[0] ?? 0) / 255, (match[1] ?? 0) / 255, (match[2] ?? 0) / 255],
  };
}

function bindProgram(gl: WebGLRenderingContext, program: WebGLProgram) {
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL method, not a React hook
  gl.useProgram(program);
}

function link(gl: WebGLRenderingContext, vert: string, frag: string) {
  const program = gl.createProgram();
  const vs = shader(gl, gl.VERTEX_SHADER, vert);
  const fs = shader(gl, gl.FRAGMENT_SHADER, frag);
  if (!program || !vs || !fs) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}
