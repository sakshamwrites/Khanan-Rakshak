// 1. Mobile Navigation Toggle
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
if (navToggle && navLinks) {
  navToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
  navLinks.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => navLinks.classList.remove("open"))
  );
}

// 2. Hero Live Telemetry Ticker
const tickerText = document.getElementById("tickerText");
if (tickerText) {
  setInterval(() => {
    const n1 = 5 + Math.floor(Math.random() * 4);
    const n2 = 6 + Math.floor(Math.random() * 4);
    const n3 = 9 + Math.floor(Math.random() * 5);
    const n4 = 4 + Math.floor(Math.random() * 4);
    const rssi = -72 - Math.floor(Math.random() * 5);
    tickerText.textContent = `LIVE CLUSTER SIM • N1: ${n1} ppm • N2: ${n2} ppm • N3: ${n3} ppm • N4: ${n4} ppm • 433 MHz RSSI: ${rssi} dBm • SLEEP: 11.4 µA`;
  }, 2400);
}

// 3. Scoped Tab Switchers
document.querySelectorAll(".tabs").forEach((tabGroup) => {
  const buttons = tabGroup.querySelectorAll(".tab-btn");
  const section = tabGroup.closest("section");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = `tab-${btn.dataset.tab}`;
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      section.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === targetId);
      });
    });
  });
});

// 4. Animate Horizontal Bar Charts on Scroll
const barObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll(".hbar-fill").forEach((bar) => {
          bar.style.width = bar.dataset.width || "0%";
        });
        barObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

document.querySelectorAll(".hbar-list").forEach((el) => barObserver.observe(el));

// 5. Two-Node Spatial-Temporal Voting Simulator + Live 4-Channel CO Waveform
const nodeInputs = [1, 2, 3, 4].map((i) => ({
  slider: document.getElementById(`node${i}`),
  valEl: document.getElementById(`val${i}`),
  link: document.getElementById(`link${i}`),
}));

const lcdPanel = document.getElementById("lcdPanel");
const lcdLine1 = document.getElementById("lcdLine1");
const lcdLine2 = document.getElementById("lcdLine2");
const simExplain = document.getElementById("simExplain");
const sirenPill = document.getElementById("sirenPill");
const sirenState = document.getElementById("sirenState");
const audioToggleBtn = document.getElementById("audioToggleBtn");
const presetBtns = document.querySelectorAll(".preset-btn");

// Industrial Siren & Tamper Beep Synthesizer (Web Audio API)
let audioCtx = null;
let soundEnabled = true;
let sirenNodes = null;
let currentAudioMode = "off"; // "off" | "siren" | "tamper"
let tamperTimer = null;

function ensureAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function stopSirenAudio() {
  if (tamperTimer) {
    clearInterval(tamperTimer);
    tamperTimer = null;
  }
  if (sirenNodes) {
    try {
      const now = audioCtx.currentTime;
      sirenNodes.masterGain.gain.cancelScheduledValues(now);
      sirenNodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.04);
      const toStop = sirenNodes;
      setTimeout(() => {
        try {
          toStop.osc1.stop();
          toStop.osc2.stop();
          toStop.lfo.stop();
        } catch (_) {}
      }, 140);
    } catch (_) {}
    sirenNodes = null;
  }
  currentAudioMode = "off";
}

function startIndustrialSiren() {
  if (!soundEnabled || currentAudioMode === "siren") return;
  stopSirenAudio();
  ensureAudioContext();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  const masterGain = audioCtx.createGain();

  osc1.type = "sawtooth";
  osc2.type = "triangle";
  osc1.frequency.setValueAtTime(780, now);
  osc2.frequency.setValueAtTime(786, now);

  // Sweep between ~500 Hz and ~1060 Hz at ~0.95 Hz (industrial wail)
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(0.95, now);
  lfoGain.gain.setValueAtTime(280, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc1.frequency);
  lfoGain.connect(osc2.frequency);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2200, now);
  filter.Q.setValueAtTime(2.2, now);

  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.16, now + 0.08);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(masterGain);
  masterGain.connect(audioCtx.destination);

  osc1.start(now);
  osc2.start(now);
  lfo.start(now);

  sirenNodes = { osc1, osc2, lfo, masterGain };
  currentAudioMode = "siren";
}

function playTamperChirp() {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  [0, 0.14].forEach((offset) => {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(1650, now + offset);
    g.gain.setValueAtTime(0.0001, now + offset);
    g.gain.linearRampToValueAtTime(0.055, now + offset + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.09);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.1);
  });
}

function startTamperAlert() {
  if (!soundEnabled || currentAudioMode === "tamper") return;
  stopSirenAudio();
  ensureAudioContext();
  if (!audioCtx) return;
  currentAudioMode = "tamper";
  playTamperChirp();
  tamperTimer = setInterval(playTamperChirp, 2200);
}

if (audioToggleBtn) {
  audioToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    audioToggleBtn.classList.toggle("muted", !soundEnabled);
    audioToggleBtn.innerHTML = soundEnabled ? "&#128266; Sound ON" : "&#128263; Muted";
    if (!soundEnabled) {
      stopSirenAudio();
    } else {
      ensureAudioContext();
      evaluateCluster(true);
    }
  });
}

function evaluateCluster(userTriggered = false) {
  const readings = nodeInputs.map((n, idx) => {
    const ppm = Number(n.slider.value);
    const online = n.link.checked;
    n.valEl.textContent = online ? `${ppm} ppm` : "OFFLINE";
    n.valEl.style.color = !online
      ? "#f87171"
      : ppm >= 100
      ? "#ef4444"
      : ppm >= 35
      ? "#fbbf24"
      : "#34d399";
    return { id: idx + 1, ppm, online };
  });

  const offlineNodes = readings.filter((r) => !r.online);
  const onlineReadings = readings.filter((r) => r.online);
  const elevatedNodes = onlineReadings.filter((r) => r.ppm >= 35);
  const spikeNodes = onlineReadings.filter((r) => r.ppm >= 100);
  const maxPpm = onlineReadings.length ? Math.max(...onlineReadings.map((r) => r.ppm)) : 0;

  lcdPanel.classList.remove("alert", "warn");
  sirenPill.classList.remove("active");

  if (spikeNodes.length >= 1) {
    lcdPanel.classList.add("alert");
    sirenPill.classList.add("active");
    lcdLine1.textContent = `CRITICAL SPIKE: NODE ${spikeNodes[0].id}`;
    lcdLine2.textContent = `CO=${spikeNodes[0].ppm}ppm >=100 | SIREN ON`;
    simExplain.textContent = `Node ${spikeNodes[0].id} crossed ≥100 ppm. Single-node acute override immediately triggers the 120 dB Panchayat siren.`;
    sirenState.textContent = "BLASTING (120 dB)";
    if (userTriggered) startIndustrialSiren();
  } else if (elevatedNodes.length >= 2) {
    lcdPanel.classList.add("alert");
    sirenPill.classList.add("active");
    const ids = elevatedNodes.map((n) => `N${n.id}`).join("+");
    lcdLine1.textContent = `EVACUATE! 2-NODE VOTE OK`;
    lcdLine2.textContent = `${ids} >=35ppm (${elevatedNodes.length}/4)`;
    simExplain.textContent = `${elevatedNodes.length} adjacent poles (${ids}) confirmed ≥35 ppm simultaneously. Genuine coal-seam seepage verified — 120 dB siren active.`;
    sirenState.textContent = "BLASTING (120 dB)";
    if (userTriggered) startIndustrialSiren();
  } else if (offlineNodes.length > 0) {
    lcdPanel.classList.add("warn");
    const lost = offlineNodes.map((n) => `N${n.id}`).join(",");
    lcdLine1.textContent = `FAULT: LOST-NODE (${lost})`;
    lcdLine2.textContent = `ONLINE: ${onlineReadings.length}/4 | MAX ${maxPpm}ppm`;
    simExplain.textContent = `Pole ${lost} missed heartbeat window (>180 s). Hub triggers distinct LOST-NODE fault alert without causing false evacuation panic.`;
    sirenState.textContent = "TAMPER FAULT";
    if (userTriggered) startTamperAlert();
  } else if (elevatedNodes.length === 1) {
    lcdPanel.classList.add("warn");
    lcdLine1.textContent = `LOCAL SMOKE: N${elevatedNodes[0].id}=${elevatedNodes[0].ppm}ppm`;
    lcdLine2.textContent = `VOTES: 1/4 (<2) | NO SIREN`;
    simExplain.textContent = `Only Node ${elevatedNodes[0].id} reads ${elevatedNodes[0].ppm} ppm (<100 ppm). Two-Node Spatial Voting suppresses this as localized chulha smoke.`;
    sirenState.textContent = "IGNORED (SAFE)";
    stopSirenAudio();
  } else {
    lcdLine1.textContent = `STATUS: ALL CLEAR (4/4 OK)`;
    lcdLine2.textContent = `MAX CO: ${maxPpm} ppm | VOTES: 0/4`;
    simExplain.textContent = `All four solar nodes are sleeping at <15 µA and reporting clean ambient air (<35 ppm).`;
    sirenState.textContent = "STANDBY";
    stopSirenAudio();
  }
}

nodeInputs.forEach((n) => {
  n.slider.addEventListener("input", () => {
    presetBtns.forEach((b) => b.classList.remove("active"));
    evaluateCluster(true);
  });
  n.link.addEventListener("change", () => {
    presetBtns.forEach((b) => b.classList.remove("active"));
    evaluateCluster(true);
  });
});

const presets = {
  normal: { vals: [8, 6, 10, 5], links: [true, true, true, true] },
  chulha: { vals: [7, 9, 58, 6], links: [true, true, true, true] },
  seepage: { vals: [48, 44, 12, 9], links: [true, true, true, true] },
  spike: { vals: [118, 12, 9, 6], links: [true, true, true, true] },
  tamper: { vals: [8, 7, 9, 5], links: [true, true, false, true] },
};

presetBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const cfg = presets[btn.dataset.preset];
    if (!cfg) return;
    presetBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    nodeInputs.forEach((n, idx) => {
      n.slider.value = cfg.vals[idx];
      n.link.checked = cfg.links[idx];
    });
    evaluateCluster(true);
  });
});

evaluateCluster(false);

// Live 4-Channel CO Oscilloscope Waveform
const waveCanvas = document.getElementById("coWaveform");
if (waveCanvas) {
  const ctx = waveCanvas.getContext("2d");
  const colors = ["#38bdf8", "#f59e0b", "#a855f7", "#10b981"];
  const history = [[], [], [], []];
  const maxPts = 64;
  for (let c = 0; c < 4; c++) {
    for (let i = 0; i < maxPts; i++) history[c].push(Number(nodeInputs[c].slider.value));
  }

  function drawWaveform() {
    const w = waveCanvas.width;
    const h = waveCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Reference threshold lines (35 ppm and 100 ppm on 0..150 scale)
    const y35 = h - (35 / 150) * (h - 14) - 7;
    const y100 = h - (100 / 150) * (h - 14) - 7;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, y35);
    ctx.lineTo(w, y35);
    ctx.stroke();

    ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, y100);
    ctx.lineTo(w, y100);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = "10px monospace";
    ctx.fillStyle = "rgba(251, 191, 36, 0.8)";
    ctx.fillText("35ppm VOTE", 6, y35 - 3);
    ctx.fillStyle = "rgba(248, 113, 113, 0.8)";
    ctx.fillText("100ppm OVERRIDE", 6, y100 - 3);

    for (let c = 0; c < 4; c++) {
      const target = nodeInputs[c].link.checked ? Number(nodeInputs[c].slider.value) : 0;
      const jitter = nodeInputs[c].link.checked ? (Math.random() - 0.5) * 2.5 : 0;
      const last = history[c][history[c].length - 1];
      const next = Math.max(0, Math.min(150, last + (target - last) * 0.25 + jitter));
      history[c].push(next);
      if (history[c].length > maxPts) history[c].shift();

      ctx.strokeStyle = colors[c];
      ctx.lineWidth = 2;
      ctx.beginPath();
      history[c].forEach((val, idx) => {
        const x = (idx / (maxPts - 1)) * w;
        const y = h - (val / 150) * (h - 14) - 7;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  }

  setInterval(drawWaveform, 120);
}

// 6. Winding S-Curve Progress Trail & Scroll-Driven Beacon
const trailContainer = document.getElementById("trailContainer");
const trailSvg = document.getElementById("trailSvg");
const trailBgPath = document.getElementById("trailBgPath");
const trailProgressPath = document.getElementById("trailProgressPath");
const trailBeacon = document.getElementById("trailBeacon");
const trailItems = document.querySelectorAll(".trail-item");

let totalPathLength = 0;

function buildWindingTrail() {
  if (!trailContainer || !trailSvg || !trailBgPath || !trailProgressPath) return;
  const rect = trailContainer.getBoundingClientRect();
  const svgRect = trailSvg.getBoundingClientRect();
  const w = svgRect.width || 320;
  const h = trailContainer.scrollHeight;

  trailSvg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  trailSvg.style.height = `${h}px`;

  const pins = Array.from(trailContainer.querySelectorAll(".trail-pin"));
  if (pins.length === 0) return;

  const points = pins.map((pin) => {
    const pRect = pin.getBoundingClientRect();
    const cy = pRect.top - rect.top + pRect.height / 2;
    const cx = pRect.left - svgRect.left + pRect.width / 2;
    return { x: cx, y: cy };
  });

  let d = `M ${points[0].x} ${Math.max(10, points[0].y - 45)} L ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const midY = (p1.y + p2.y) / 2;
    d += ` C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x} ${Math.min(h - 10, last.y + 45)}`;

  trailBgPath.setAttribute("d", d);
  trailProgressPath.setAttribute("d", d);

  totalPathLength = trailProgressPath.getTotalLength();
  trailProgressPath.style.strokeDasharray = `${totalPathLength}`;
  updateTrailScroll();
}

function updateTrailScroll() {
  if (!trailContainer || !totalPathLength) return;
  const rect = trailContainer.getBoundingClientRect();
  const vh = window.innerHeight;
  const start = vh * 0.72;
  const scrolled = start - rect.top;
  const progress = Math.max(0.06, Math.min(1, scrolled / (rect.height * 0.9)));

  const drawLen = totalPathLength * progress;
  trailProgressPath.style.strokeDashoffset = `${totalPathLength - drawLen}`;

  const pt = trailProgressPath.getPointAtLength(drawLen);
  if (trailBeacon && pt) {
    trailBeacon.setAttribute("transform", `translate(${pt.x}, ${pt.y})`);
  }
}

const trailObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  },
  { threshold: 0.15 }
);

trailItems.forEach((item) => trailObserver.observe(item));

window.addEventListener("load", buildWindingTrail);
window.addEventListener("resize", buildWindingTrail);
window.addEventListener("scroll", updateTrailScroll, { passive: true });
buildWindingTrail();

// 8. Process Video Chapter Controls
const processVideo = document.getElementById("processVideo");
const chapterBtns = document.querySelectorAll(".chapter-btn");

if (processVideo && chapterBtns.length) {
  const chapterTimes = Array.from(chapterBtns).map((b) => Number(b.dataset.time));

  chapterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = Number(btn.dataset.time) || 0;
      processVideo.currentTime = t;
      processVideo.play().catch(() => {});
      chapterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  processVideo.addEventListener("timeupdate", () => {
    const cur = processVideo.currentTime;
    let activeIdx = 0;
    for (let i = 0; i < chapterTimes.length; i++) {
      if (cur >= chapterTimes[i] - 0.15) activeIdx = i;
    }
    chapterBtns.forEach((b, i) => b.classList.toggle("active", i === activeIdx));
  });
}

// 7. FAQ Accordion
document.querySelectorAll(".faq-question").forEach((btn) => {
  btn.addEventListener("click", () => {
    const item = btn.closest(".faq-item");
    const isOpen = item.classList.contains("open");
    document.querySelectorAll(".faq-item").forEach((el) => {
      el.classList.remove("open");
      const icon = el.querySelector(".faq-icon");
      if (icon) icon.textContent = "+";
    });
    if (!isOpen) {
      item.classList.add("open");
      const icon = item.querySelector(".faq-icon");
      if (icon) icon.innerHTML = "&minus;";
    }
  });
});
