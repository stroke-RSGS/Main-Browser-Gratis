/**
 * MBG Shared SDK v2 — Main Browser Gratis (Kopgab Merah Putih)
 * localStorage high scores, play counts, Web Audio procedural SFX, haptics,
 * glassmorphic topbar HUD, and future ad hook stub.
 */
(function (global) {
  const PREFIX = "mbg_v1_";
  let audioCtx = null;

  function safeGet(key, fallback) {
    try {
      const v = global.localStorage.getItem(PREFIX + key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function safeSet(key, val) {
    try { global.localStorage.setItem(PREFIX + key, String(val)); } catch (e) {}
  }

  function ensureAudio() {
    if (!audioCtx && (global.AudioContext || global.webkitAudioContext)) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function isMuted() { return safeGet("muted", "0") === "1"; }
  function setMuted(m) { safeSet("muted", m ? "1" : "0"); return m; }

  function tone(freq, dur = 0.08, type = "sine", gainVal = 0.12, endFreq = null) {
    if (isMuted()) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.015);
  }

  function noiseBurst(dur = 0.16, gainVal = 0.1, freq = 1200) {
    if (isMuted()) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const buf = ctx.createBuffer(1, Math.floor(sampleRate * dur), sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(now); src.stop(now + dur);
  }

  const audio = {
    isMuted,
    toggleMute() { return setMuted(!isMuted()); },
    click() { tone(540, 0.045, "triangle", 0.08, 720); },
    coin() {
      tone(880, 0.06, "sine", 0.1, 1180);
      setTimeout(() => tone(1320, 0.11, "sine", 0.1, 1660), 60);
    },
    good() {
      tone(523, 0.08, "triangle", 0.11);
      setTimeout(() => tone(659, 0.08, "triangle", 0.11), 65);
      setTimeout(() => tone(784, 0.13, "triangle", 0.12), 130);
    },
    bad() { tone(210, 0.18, "sawtooth", 0.1, 95); },
    crash() {
      noiseBurst(0.28, 0.18, 420);
      tone(135, 0.3, "sawtooth", 0.15, 38);
    },
    sizzle() { noiseBurst(0.22, 0.06, 3600); },
    whoosh() { noiseBurst(0.14, 0.07, 1400); },
    horn() {
      if (isMuted()) return;
      tone(392, 0.19, "sawtooth", 0.075, 388);
      tone(494, 0.19, "sawtooth", 0.065, 490);
    },
    shot() {
      noiseBurst(0.12, 0.22, 1600);
      tone(820, 0.1, "square", 0.12, 65);
    },
    jump() { tone(250, 0.12, "sine", 0.1, 590); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, "triangle", 0.12), i * 80));
    },
    tone,
    noiseBurst
  };

  function getHighScore(slug) {
    const n = Number(safeGet("hs_" + slug, "0"));
    return Number.isFinite(n) ? n : 0;
  }

  function saveHighScore(slug, score, lowerIsBetter = false) {
    const s = Number(score);
    if (!Number.isFinite(s)) return getHighScore(slug);
    const prev = getHighScore(slug);
    if (prev === 0 || (lowerIsBetter ? s < prev : s > prev)) {
      safeSet("hs_" + slug, Math.round(s));
      return Math.round(s);
    }
    return prev;
  }

  function getPlays(slug) { return Number(safeGet("plays_" + slug, "0")) || 0; }
  function recordPlay(slug) {
    const next = getPlays(slug) + 1;
    safeSet("plays_" + slug, next);
    safeSet("last_played", slug);
    return next;
  }
  function getLastPlayed() { return safeGet("last_played", ""); }

  function vibrate(ms = 22) {
    try {
      if (global.navigator && typeof global.navigator.vibrate === "function") {
        global.navigator.vibrate(ms);
      }
    } catch (e) {}
  }

  function showAdHook(placement = "interstitial") {
    if (global.console) {
      console.info("[MBG AdHook]", placement, "(stub aktif)");
    }
  }

  function mountTopBar(opts = {}) {
    const title = opts.title || "MBG Game";
    const slug = opts.slug || "";
    const backUrl = opts.backUrl || "../../index.html";
    if (slug) recordPlay(slug);

    const style = document.createElement("style");
    style.textContent = `
      .mbg-topbar {
        position: fixed; top: 0; left: 0; right: 0; height: 48px; z-index: 9999;
        display: flex; align-items: center; justify-content: space-between;
        padding: 0 10px; background: rgba(9,14,26,0.9); backdrop-filter: blur(10px);
        border-bottom: 1px solid rgba(255,255,255,0.12);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc; box-sizing: border-box;
      }
      .mbg-topbar::before {
        content: ""; position: absolute; top: 0; left: 0; right: 0; height: 2px;
        background: linear-gradient(90deg, #ef4444 0 50%, #f8fafc 50% 100%);
      }
      .mbg-tb-left, .mbg-tb-right { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .mbg-tb-btn {
        background: rgba(255,255,255,0.09); color: #f8fafc; border: 1px solid rgba(255,255,255,0.16);
        border-radius: 10px; padding: 6px 10px; font-size: 12px; font-weight: 800;
        text-decoration: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
        white-space: nowrap; transition: background 0.15s ease, transform 0.1s ease;
      }
      .mbg-tb-btn:hover { background: rgba(255,255,255,0.16); }
      .mbg-tb-btn:active { transform: scale(0.95); }
      .mbg-tb-title { font-weight: 900; font-size: 13.5px; letter-spacing: 0.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 42vw; }
      .mbg-tb-badge {
        background: linear-gradient(135deg, rgba(239,68,68,0.22), rgba(245,158,11,0.18));
        border: 1px solid rgba(251,191,36,0.38);
        color: #fde68a; border-radius: 999px; padding: 3px 9px; font-size: 11.5px; font-weight: 800;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);

    const bar = document.createElement("div");
    bar.className = "mbg-topbar";
    const initBest = slug ? getHighScore(slug) : 0;
    const initBestText = slug === "wild-west-draw" && initBest > 0 ? initBest + " ms" : initBest.toLocaleString("id-ID");
    bar.innerHTML = `
      <div class="mbg-tb-left">
        <a class="mbg-tb-btn" href="${backUrl}" aria-label="Kembali ke Portal">← Portal</a>
        <span class="mbg-tb-title">${title}</span>
      </div>
      <div class="mbg-tb-right">
        <span class="mbg-tb-badge" id="mbg-tb-best">Best: ${initBestText}</span>
        <button class="mbg-tb-btn" id="mbg-tb-mute" type="button" aria-label="Toggle Suara">${isMuted() ? "🔇" : "🔊"}</button>
      </div>
    `;
    document.body.appendChild(bar);

    const muteBtn = bar.querySelector("#mbg-tb-mute");
    muteBtn.addEventListener("click", () => {
      const m = audio.toggleMute();
      muteBtn.textContent = m ? "🔇" : "🔊";
      if (!m) audio.click();
    });

    return {
      updateBest(val) {
        const el = bar.querySelector("#mbg-tb-best");
        if (el) el.textContent = "Best: " + (typeof val === "number" ? val.toLocaleString("id-ID") : val);
      },
      el: bar
    };
  }

  global.MBG = {
    audio,
    getHighScore,
    saveHighScore,
    getPlays,
    recordPlay,
    getLastPlayed,
    vibrate,
    showAdHook,
    mountTopBar
  };
})(window);
