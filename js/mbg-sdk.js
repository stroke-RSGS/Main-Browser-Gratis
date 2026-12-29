/**
 * MBG Shared SDK — Main Browser Gratis (Kopgab Merah Putih)
 * Zero-dependency helper for localStorage high scores, play counts,
 * Web Audio SFX, mobile haptics, portal topbar HUD, and future ad hooks.
 */
(function (global) {
  const PREFIX = "mbg_v1_";
  let audioCtx = null;

  function safeGet(key, fallback) {
    try {
      const v = global.localStorage.getItem(PREFIX + key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }
  function safeSet(key, val) {
    try {
      global.localStorage.setItem(PREFIX + key, String(val));
    } catch (e) {}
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

  function isMuted() {
    return safeGet("muted", "0") === "1";
  }

  function setMuted(m) {
    safeSet("muted", m ? "1" : "0");
    return m;
  }

  function tone(freq, dur = 0.08, type = "sine", gainVal = 0.12, endFreq = null) {
    if (isMuted()) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  const audio = {
    isMuted,
    toggleMute() {
      return setMuted(!isMuted());
    },
    click() { tone(520, 0.05, "triangle", 0.09, 680); },
    coin() {
      tone(880, 0.07, "sine", 0.11, 1180);
      setTimeout(() => tone(1320, 0.1, "sine", 0.1, 1560), 65);
    },
    good() {
      tone(523, 0.08, "triangle", 0.12);
      setTimeout(() => tone(659, 0.08, "triangle", 0.12), 70);
      setTimeout(() => tone(784, 0.12, "triangle", 0.12), 140);
    },
    bad() { tone(210, 0.18, "sawtooth", 0.11, 110); },
    crash() { tone(140, 0.28, "sawtooth", 0.16, 42); },
    horn() {
      if (isMuted()) return;
      tone(392, 0.18, "sawtooth", 0.08, 390);
      tone(494, 0.18, "sawtooth", 0.07, 492);
    },
    shot() { tone(900, 0.11, "square", 0.16, 70); },
    jump() { tone(260, 0.11, "sine", 0.1, 560); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.16, "triangle", 0.12), i * 85));
    },
    tone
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

  function getPlays(slug) {
    return Number(safeGet("plays_" + slug, "0")) || 0;
  }

  function recordPlay(slug) {
    const next = getPlays(slug) + 1;
    safeSet("plays_" + slug, next);
    safeSet("last_played", slug);
    return next;
  }

  function getLastPlayed() {
    return safeGet("last_played", "");
  }

  function vibrate(ms = 25) {
    try {
      if (global.navigator && typeof global.navigator.vibrate === "function") {
        global.navigator.vibrate(ms);
      }
    } catch (e) {}
  }

  function showAdHook(placement = "interstitial") {
    // Ready for H5 Games Ads / AdSense / GameDistribution SDK hook
    if (global.console) {
      console.info("[MBG AdHook]", placement, "(stub aktif — pasang SDK iklan setelah review)");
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
        padding: 0 10px; background: rgba(11,17,32,0.88); backdrop-filter: blur(8px);
        border-bottom: 1px solid rgba(255,255,255,0.12);
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #f8fafc; box-sizing: border-box;
      }
      .mbg-tb-left, .mbg-tb-right { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .mbg-tb-btn {
        background: rgba(255,255,255,0.1); color: #f8fafc; border: 1px solid rgba(255,255,255,0.15);
        border-radius: 10px; padding: 6px 10px; font-size: 13px; font-weight: 700;
        text-decoration: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;
        white-space: nowrap;
      }
      .mbg-tb-btn:active { transform: scale(0.96); }
      .mbg-tb-title { font-weight: 800; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 44vw; }
      .mbg-tb-badge {
        background: rgba(239,68,68,0.2); border: 1px solid rgba(239,68,68,0.45);
        color: #fca5a5; border-radius: 999px; padding: 3px 9px; font-size: 12px; font-weight: 700;
        white-space: nowrap;
      }
    `;
    document.head.appendChild(style);

    const bar = document.createElement("div");
    bar.className = "mbg-topbar";
    bar.innerHTML = `
      <div class="mbg-tb-left">
        <a class="mbg-tb-btn" href="${backUrl}" aria-label="Kembali ke Portal">← Portal</a>
        <span class="mbg-tb-title">${title}</span>
      </div>
      <div class="mbg-tb-right">
        <span class="mbg-tb-badge" id="mbg-tb-best">Best: ${slug ? getHighScore(slug) : 0}</span>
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
        if (el) el.textContent = "Best: " + val;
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
