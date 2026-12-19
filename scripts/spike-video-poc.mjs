#!/usr/bin/env node
/**
 * Spike #101 proof-of-concept: deterministic frame-by-frame video export of the real
 * Git Wrapped Story (DOM + Tailwind + Motion + Three.js WebGL + OfflineAudioContext)
 * using headless Chromium over raw CDP (zero npm dependencies) + ffmpeg H.264/AAC MP4.
 *
 * Usage:
 *   node scripts/spike-video-poc.mjs \
 *     --url http://127.0.0.1:3000/spike-video-poc?manual=1 \
 *     --out /tmp/wrapped-poc.mp4 \
 *     --width 1080 --height 1920 --fps 30 --gl swiftshader
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

function parseArgs(argv) {
  const args = {
    url: "http://localhost:3000/spike-video-poc?manual=1",
    out: "/tmp/git-wrapped-poc.mp4",
    width: 1080,
    height: 1920,
    fps: 30,
    gl: "swiftshader", // "swiftshader" (CPU WebGL like a VPS) | "gpu" (native GPU)
    maxSec: 0, // 0 = full timeline
    format: "jpeg", // "jpeg" | "png"
    chrome: process.env.CHROME_PATH || "/usr/sbin/chromium",
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === "--url") {
      args.url = v;
      i++;
    } else if (k === "--out") {
      args.out = v;
      i++;
    } else if (k === "--width") {
      args.width = Number(v);
      i++;
    } else if (k === "--height") {
      args.height = Number(v);
      i++;
    } else if (k === "--fps") {
      args.fps = Number(v);
      i++;
    } else if (k === "--gl") {
      args.gl = v;
      i++;
    } else if (k === "--max-sec") {
      args.maxSec = Number(v);
      i++;
    } else if (k === "--format") {
      args.format = v;
      i++;
    } else if (k === "--chrome") {
      args.chrome = v;
      i++;
    }
  }
  return args;
}

/** Reads Linux /proc tree RSS and Peak RSS (VmHWM) in MB for a PID and its children. */
function readProcessTreeMemoryMb(rootPid) {
  let totalRssKb = 0;
  let totalHwmKb = 0;
  try {
    const entries = fs.readdirSync("/proc");
    const pids = new Set([rootPid]);
    const ppidMap = new Map();
    for (const name of entries) {
      if (!/^\d+$/.test(name)) continue;
      try {
        const status = fs.readFileSync(`/proc/${name}/status`, "utf8");
        const ppid = Number(status.match(/^PPid:\s+(\d+)/m)?.[1] ?? -1);
        ppidMap.set(Number(name), ppid);
      } catch {}
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const [pid, ppid] of ppidMap) {
        if (pids.has(ppid) && !pids.has(pid)) {
          pids.add(pid);
          changed = true;
        }
      }
    }
    for (const pid of pids) {
      try {
        const status = fs.readFileSync(`/proc/${pid}/status`, "utf8");
        totalRssKb += Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0);
        totalHwmKb += Number(status.match(/^VmHWM:\s+(\d+)/m)?.[1] ?? 0);
      } catch {}
    }
  } catch {}
  return {
    rssMb: Math.round(totalRssKb / 1024),
    hwmMb: Math.round(totalHwmKb / 1024),
  };
}

/**
 * Injected before page scripts via Page.addScriptToEvaluateOnNewDocument.
 * Starts in live mode so Next.js hydration and Three.js dynamic import finish quickly,
 * then switches to deterministic virtual time when __vclock.enable() is called.
 */
const VIRTUAL_CLOCK_SCRIPT = `(() => {
  const realPerfNow = performance.now.bind(performance);
  const realDateNow = Date.now.bind(Date);
  const realRAF = window.requestAnimationFrame.bind(window);
  const realCAF = window.cancelAnimationFrame.bind(window);
  const realSetTimeout = window.setTimeout.bind(window);
  const realClearTimeout = window.clearTimeout.bind(window);
  const realSetInterval = window.setInterval.bind(window);
  const realClearInterval = window.clearInterval.bind(window);

  let virtual = false;
  let vNow = 0;
  let epochBase = realDateNow();
  let nextId = 1;
  const rafQueue = new Map();
  const timers = new Map();
  const animStarts = new WeakMap();
  const animFinished = new WeakSet();

  performance.now = () => (virtual ? vNow : realPerfNow());
  Date.now = () => (virtual ? Math.round(epochBase + vNow) : realDateNow());

  window.requestAnimationFrame = (cb) => {
    if (!virtual) return realRAF(cb);
    const id = nextId++;
    rafQueue.set(id, cb);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    if (!virtual) return realCAF(id);
    rafQueue.delete(id);
  };

  window.setTimeout = (fn, delay = 0, ...args) => {
    if (!virtual) return realSetTimeout(fn, delay, ...args);
    const id = nextId++;
    timers.set(id, {
      fn: typeof fn === "function" ? () => fn(...args) : () => eval(fn),
      at: vNow + Math.max(0, Number(delay) || 0),
      interval: null,
    });
    return id;
  };
  window.clearTimeout = (id) => {
    if (!virtual) return realClearTimeout(id);
    timers.delete(id);
  };
  window.setInterval = (fn, delay = 0, ...args) => {
    if (!virtual) return realSetInterval(fn, delay, ...args);
    const id = nextId++;
    const step = Math.max(1, Number(delay) || 1);
    timers.set(id, {
      fn: typeof fn === "function" ? () => fn(...args) : () => eval(fn),
      at: vNow + step,
      interval: step,
    });
    return id;
  };
  window.clearInterval = (id) => {
    if (!virtual) return realClearInterval(id);
    timers.delete(id);
  };

  function syncAnimations() {
    for (const anim of document.getAnimations()) {
      if (animFinished.has(anim)) continue;
      if (!animStarts.has(anim)) {
        animStarts.set(anim, vNow);
      }
      const start = animStarts.get(anim);
      const elapsed = Math.max(0, vNow - start);
      const timing = anim.effect?.getComputedTiming?.();
      const duration = typeof timing?.duration === "number" ? timing.duration : 0;
      const delay = typeof timing?.delay === "number" ? timing.delay : 0;
      const iterations = timing?.iterations ?? 1;
      const finite = Number.isFinite(iterations) && duration > 0;
      const total = finite ? delay + duration * iterations : Infinity;

      if (finite && elapsed >= total) {
        animFinished.add(anim);
        try {
          anim.currentTime = total;
          anim.finish();
        } catch {}
      } else {
        try {
          if (anim.playState === "running") anim.pause();
          anim.currentTime = elapsed;
        } catch {}
      }
    }
  }

  function flushTimers() {
    for (let guard = 0; guard < 100; guard++) {
      let dueId = null;
      let dueAt = Infinity;
      for (const [id, t] of timers) {
        if (t.at <= vNow && t.at < dueAt) {
          dueAt = t.at;
          dueId = id;
        }
      }
      if (dueId === null) break;
      const entry = timers.get(dueId);
      if (entry.interval !== null) {
        entry.at += entry.interval;
      } else {
        timers.delete(dueId);
      }
      try {
        entry.fn();
      } catch (err) {
        console.error("[vclock timer]", err);
      }
    }
  }

  function flushRaf() {
    const batch = Array.from(rafQueue.entries());
    rafQueue.clear();
    for (const [, cb] of batch) {
      try {
        cb(vNow);
      } catch (err) {
        console.error("[vclock raf]", err);
      }
    }
  }

  window.__vclock = {
    enable() {
      virtual = true;
      vNow = 0;
      epochBase = realDateNow();
    },
    async step(dtMs) {
      vNow += dtMs;
      flushTimers();
      syncAnimations();
      flushRaf();
      // Let React commit state updates triggered by animationend/timers, then sync newly mounted animations.
      await new Promise((r) => realSetTimeout(r, 0));
      syncAnimations();
      // Wait for Chromium compositor to paint the updated DOM + WebGL buffer before screenshot.
      await new Promise((r) => realRAF(() => realRAF(r)));
      return vNow;
    },
    now: () => vNow,
  };
})();`;

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (err) => reject(err));
    });
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error)
          reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      }
    });
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function waitForDevTools(port, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find(
          (t) => t.type === "page" && t.webSocketDebuggerUrl,
        );
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Timed out waiting for Chromium DevTools endpoint");
}

async function evalJs(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(
      `Page exception: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`,
    );
  }
  return res.result?.value;
}

async function main() {
  const opts = parseArgs(process.argv);
  const debugPort = 9222 + Math.floor(Math.random() * 500);
  const userDataDir = fs.mkdtempSync(
    path.join(os.tmpdir(), "git-wrapped-cdp-"),
  );
  const wavPath = path.join(userDataDir, "soundtrack.wav");

  const glFlags =
    opts.gl === "none"
      ? ["--disable-webgl", "--disable-webgl2", "--disable-gpu"]
      : opts.gl === "swiftshader"
        ? [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--disable-gpu-sandbox",
          ]
        : [
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--use-gl=angle",
            "--use-angle=vulkan",
            "--enable-features=Vulkan",
          ];

  const chromeArgs = [
    "--headless=new",
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--autoplay-policy=no-user-gesture-required",
    "--hide-scrollbars",
    "--mute-audio",
    ...glFlags,
    "about:blank",
  ];

  const t0 = performance.now();
  const chrome = spawn(opts.chrome, chromeArgs, {
    stdio: ["ignore", "ignore", "pipe"],
  });
  let chromeStderr = "";
  chrome.stderr.on("data", (d) => {
    chromeStderr += d.toString();
  });

  let cdp;
  let peakChromeMb = 0;
  let peakFfmpegMb = 0;
  const memTimer = setInterval(() => {
    const m = readProcessTreeMemoryMb(chrome.pid);
    if (m.hwmMb > peakChromeMb) peakChromeMb = m.hwmMb;
    if (m.rssMb > peakChromeMb) peakChromeMb = m.rssMb;
  }, 250);

  try {
    const wsUrl = await waitForDevTools(debugPort);
    cdp = new CdpClient(wsUrl);

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    // 9:16 logical viewport @ dpr=2 so cqw typography & Three.js dpr=[1,1.75] stay razor sharp.
    const dpr = 2;
    const cssWidth = Math.round(opts.width / dpr);
    const cssHeight = Math.round(opts.height / dpr);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: cssWidth,
      height: cssHeight,
      deviceScaleFactor: dpr,
      mobile: true,
    });

    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: VIRTUAL_CLOCK_SCRIPT,
    });

    await cdp.send("Page.navigate", { url: opts.url });

    // Wait for fonts + Three.js chunk preload
    const readyDeadline = Date.now() + 25_000;
    let isReady = false;
    while (Date.now() < readyDeadline) {
      isReady = await evalJs(cdp, "Boolean(window.__spikeVideo?.ready)");
      if (isReady) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!isReady) {
      const state = await evalJs(
        cdp,
        "({ href: location.href, readyState: document.readyState, hasSpike: Boolean(window.__spikeVideo), bodyText: document.body?.innerText?.slice(0, 200) })",
      );
      throw new Error(
        `Timed out waiting for __spikeVideo.ready: ${JSON.stringify(state)}`,
      );
    }

    // Probe WebGL renderer + WebCodecs support inside this browser
    const envProbe = await evalJs(
      cdp,
      `(async () => {
        const c = document.createElement("canvas");
        const gl = c.getContext("webgl2") || c.getContext("webgl");
        const dbg = gl?.getExtension("WEBGL_debug_renderer_info");
        const renderer = gl ? (dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) : "NONE";
        const vcVideo = typeof VideoEncoder !== "undefined"
          ? (await VideoEncoder.isConfigSupported({ codec: "avc1.640028", width: 1080, height: 1920, bitrate: 4_000_000, framerate: 30 })).supported
          : false;
        const vcAudio = typeof AudioEncoder !== "undefined"
          ? (await AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 })).supported
          : false;
        return { renderer, vcVideo, vcAudio, timeline: window.__spikeVideo.timeline };
      })()`,
    );

    // Synthesize exact procedural Web Audio soundtrack offline via OfflineAudioContext
    const audioResult = await evalJs(
      cdp,
      "window.__spikeVideo.renderAudioBase64()",
    );
    fs.writeFileSync(wavPath, Buffer.from(audioResult.base64, "base64"));

    const fullSec = audioResult.durationSec;
    const captureSec =
      opts.maxSec > 0 ? Math.min(opts.maxSec, fullSec) : fullSec;
    const totalFrames = Math.ceil(captureSec * opts.fps);
    const dtMs = 1000 / opts.fps;

    // Engage deterministic virtual clock, then mount <Story> at exact t = 0
    await evalJs(
      cdp,
      `(() => {
        window.__vclock.enable();
        window.__spikeVideo.start();
      })()`,
    );
    // Warm one initial React commit + WebGL canvas creation before frame 0
    await evalJs(cdp, "window.__vclock.step(0)");
    await new Promise((r) => setTimeout(r, 300));
    await evalJs(cdp, "window.__vclock.step(0)");

    // Spawn ffmpeg to encode piped frames + offline WAV -> social-ready MP4 (H.264 High 4:2:0 + AAC + faststart)
    fs.mkdirSync(path.dirname(opts.out), { recursive: true });
    const codecIn = opts.format === "png" ? "png" : "mjpeg";
    const ffmpeg = spawn(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        codecIn,
        "-framerate",
        String(opts.fps),
        "-i",
        "pipe:0",
        "-i",
        wavPath,
        "-t",
        captureSec.toFixed(3),
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "22",
        "-profile:v",
        "high",
        "-level",
        "4.1",
        "-vf",
        "scale=in_range=full:out_range=tv,format=yuv420p",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-movflags",
        "+faststart",
        "-shortest",
        opts.out,
      ],
      { stdio: ["pipe", "ignore", "pipe"] },
    );

    let ffmpegStderr = "";
    ffmpeg.stderr.on("data", (d) => {
      ffmpegStderr += d.toString();
    });
    const ffMemTimer = setInterval(() => {
      const m = readProcessTreeMemoryMb(ffmpeg.pid);
      if (m.hwmMb > peakFfmpegMb) peakFfmpegMb = m.hwmMb;
    }, 250);

    const frameTimes = [];
    const captureStarted = performance.now();

    for (let f = 0; f < totalFrames; f++) {
      const fStart = performance.now();
      if (f > 0) {
        await evalJs(cdp, `window.__vclock.step(${dtMs})`);
      }
      const shot = await cdp.send("Page.captureScreenshot", {
        format: opts.format,
        ...(opts.format === "jpeg" ? { quality: 94 } : {}),
        fromSurface: true,
      });
      const buf = Buffer.from(shot.data, "base64");
      if (!ffmpeg.stdin.write(buf)) {
        await new Promise((r) => ffmpeg.stdin.once("drain", r));
      }
      frameTimes.push(performance.now() - fStart);
    }

    ffmpeg.stdin.end();
    const exitCode = await new Promise((resolve) =>
      ffmpeg.on("close", resolve),
    );
    clearInterval(ffMemTimer);
    if (exitCode !== 0) {
      throw new Error(`ffmpeg failed (${exitCode}): ${ffmpegStderr}`);
    }

    const totalMs = performance.now() - t0;
    const captureMs = performance.now() - captureStarted;
    const sorted = [...frameTimes].sort((a, b) => a - b);
    const avgFrameMs =
      frameTimes.reduce((s, x) => s + x, 0) / frameTimes.length;
    const p95FrameMs = sorted[Math.floor(sorted.length * 0.95)] ?? avgFrameMs;
    const fileSizeBytes = fs.statSync(opts.out).size;

    const report = {
      url: opts.url,
      output: opts.out,
      resolution: `${opts.width}x${opts.height}`,
      fps: opts.fps,
      glMode: opts.gl,
      webglRenderer: envProbe.renderer,
      webCodecsProbe: {
        h264VideoEncoder: envProbe.vcVideo,
        aacAudioEncoder: envProbe.vcAudio,
      },
      slides: envProbe.timeline,
      clipDurationSec: Number(captureSec.toFixed(2)),
      framesCaptured: totalFrames,
      audioOfflineRenderMs: audioResult.renderMs,
      avgFrameMs: Number(avgFrameMs.toFixed(1)),
      p95FrameMs: Number(p95FrameMs.toFixed(1)),
      captureWallSec: Number((captureMs / 1000).toFixed(2)),
      totalWallSec: Number((totalMs / 1000).toFixed(2)),
      extrapolated60sStorySec: Number(
        ((60 * opts.fps * avgFrameMs) / 1000).toFixed(1),
      ),
      peakChromeRssMb: peakChromeMb,
      peakFfmpegRssMb: peakFfmpegMb,
      outputSizeMb: Number((fileSizeBytes / (1024 * 1024)).toFixed(2)),
    };

    console.log(JSON.stringify(report, null, 2));
  } finally {
    clearInterval(memTimer);
    cdp?.close();
    chrome.kill("SIGKILL");
    fs.rmSync(userDataDir, { recursive: true, force: true });
    if (chromeStderr && process.env.DEBUG_CHROME) {
      console.error(chromeStderr);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
