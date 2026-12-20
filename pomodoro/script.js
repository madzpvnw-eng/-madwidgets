(function () {
    const STORAGE_ROUNDS_KEY = "madwidgets-pomo-rounds";

    const cardEl = document.getElementById("pomo-card");
    const titleEl = document.getElementById("pomo-title");
    const subtitleEl = document.getElementById("pomo-subtitle");
    const toggleSwitch = document.getElementById("pomo-toggle");
    const dialStage = document.getElementById("pomo-dial-stage");
    const svgEl = document.getElementById("pomo-svg");
    const dotsLayer = document.getElementById("pomo-dots-layer");
    const arcTrack = document.getElementById("pomo-arc-track");
    const arcActive = document.getElementById("pomo-arc-active");
    const knobEl = document.getElementById("pomo-knob");
    const minLabelEl = document.getElementById("pomo-min-label");
    const maxLabelEl = document.getElementById("pomo-max-label");
    const orbBtn = document.getElementById("pomo-orb-btn");
    const minEl = document.getElementById("pomo-min");
    const secEl = document.getElementById("pomo-sec");
    const sessionsEl = document.getElementById("pomo-sessions");
    const modeBtn = document.getElementById("pomo-mode-btn");
    const modeIconEl = document.getElementById("pomo-mode-icon");
    const modeLabelEl = document.getElementById("pomo-mode-label");
    const resetBtn = document.getElementById("pomo-reset-btn");

    const params = new URLSearchParams(window.location.search);
    const paramFocus = parseInt(params.get("focus") || "", 10);
    const paramShort = parseInt(params.get("short") || "", 10);
    const paramLong = parseInt(params.get("long") || "", 10);

    const MODE_ORDER = ["focus", "short", "long"];
    const MODES = {
        focus: {
            title: "Deep Focus",
            subtitle: "Stay calm and protect your focus.",
            pill: "Focus",
            icon: "brain",
            minMin: 5,
            maxMin: 60,
            defaultMin: (paramFocus >= 5 && paramFocus <= 60) ? paramFocus : 25
        },
        short: {
            title: "Short Break",
            subtitle: "Step back and recharge gently.",
            pill: "Short",
            icon: "coffee",
            minMin: 1,
            maxMin: 20,
            defaultMin: (paramShort >= 1 && paramShort <= 20) ? paramShort : 5
        },
        long: {
            title: "Long Break",
            subtitle: "Reset your mind for the next round.",
            pill: "Long",
            icon: "sunset",
            minMin: 5,
            maxMin: 45,
            defaultMin: (paramLong >= 5 && paramLong <= 45) ? paramLong : 15
        }
    };

    // Semicircle geometry inside viewBox 0 0 320 205
    const CX = 160;
    const CY = 158;
    const R = 112;
    const R_DOTS = 132;
    const START_DEG = 180; // left end
    const END_DEG = 0;     // right end

    const SVG_NS = "http://www.w3.org/2000/svg";

    function polarToCartesian(cx, cy, r, deg) {
        const rad = (deg * Math.PI) / 180;
        return {
            x: cx + r * Math.cos(rad),
            y: cy - r * Math.sin(rad)
        };
    }

    function describeArc(cx, cy, r, startDeg, endDeg) {
        const s = polarToCartesian(cx, cy, r, startDeg);
        const e = polarToCartesian(cx, cy, r, endDeg);
        const span = Math.abs(startDeg - endDeg);
        const largeArc = span > 180 ? 1 : 0;
        // Sweep clockwise along upper semicircle (sweep=1 when going from 180 toward 0)
        return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
    }

    function buildScaleDots() {
        dotsLayer.innerHTML = "";
        const count = 17;
        for (let i = 0; i < count; i++) {
            const t = i / (count - 1);
            const deg = START_DEG - t * (START_DEG - END_DEG);
            const pt = polarToCartesian(CX, CY, R_DOTS, deg);
            const c = document.createElementNS(SVG_NS, "circle");
            c.setAttribute("cx", pt.x.toFixed(2));
            c.setAttribute("cy", pt.y.toFixed(2));
            c.setAttribute("r", i === 0 || i === count - 1 ? "2.4" : "1.8");
            c.setAttribute("class", "pomo-scale-dot");
            c.setAttribute("opacity", i % 2 === 0 ? "0.78" : "0.42");
            dotsLayer.appendChild(c);
        }
    }

    let currentMode = "focus";
    let customMinutes = {
        focus: MODES.focus.defaultMin,
        short: MODES.short.defaultMin,
        long: MODES.long.defaultMin
    };
    let totalSeconds = customMinutes.focus * 60;
    let remainingSeconds = totalSeconds;
    let isRunning = false;
    let timerInterval = null;
    let completedRounds = 0;

    try {
        completedRounds = Math.max(0, parseInt(localStorage.getItem(STORAGE_ROUNDS_KEY) || "0", 10) || 0);
    } catch (_) {}

    function updateRoundsDots() {
        const dots = sessionsEl.querySelectorAll(".sdot");
        const activeCount = completedRounds % 4;
        dots.forEach((d, idx) => {
            d.classList.toggle("done", idx < activeCount || (completedRounds > 0 && activeCount === 0));
        });
    }

    function getArcFraction() {
        const cfg = MODES[currentMode];
        if (isRunning || remainingSeconds < totalSeconds) {
            return totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;
        }
        const mins = remainingSeconds / 60;
        return Math.max(0, Math.min(1, (mins - cfg.minMin) / (cfg.maxMin - cfg.minMin)));
    }

    function renderArcAndReadout() {
        const mins = Math.floor(remainingSeconds / 60);
        const secs = remainingSeconds % 60;
        minEl.textContent = String(mins).padStart(2, "0");
        secEl.textContent = `:${String(secs).padStart(2, "0")}`;

        const frac = getArcFraction();
        const knobDeg = START_DEG - frac * (START_DEG - END_DEG);
        const knobPt = polarToCartesian(CX, CY, R, knobDeg);

        if (frac <= 0.004) {
            arcActive.setAttribute("d", "");
        } else {
            arcActive.setAttribute("d", describeArc(CX, CY, R, START_DEG, knobDeg));
        }
        knobEl.setAttribute("transform", `translate(${knobPt.x.toFixed(2)}, ${knobPt.y.toFixed(2)})`);
        knobEl.setAttribute("aria-valuenow", String(mins));

        // Subtle dim on scale dots past current progress
        const dots = dotsLayer.querySelectorAll(".pomo-scale-dot");
        dots.forEach((dot, i) => {
            const dt = i / Math.max(1, dots.length - 1);
            dot.style.opacity = dt <= frac ? "0.95" : "0.35";
        });
    }

    function applyModeUi() {
        const cfg = MODES[currentMode];
        cardEl.setAttribute("data-mode", currentMode);
        titleEl.textContent = cfg.title;
        subtitleEl.textContent = cfg.subtitle;
        modeLabelEl.textContent = cfg.pill;
        minLabelEl.textContent = `${cfg.minMin}m`;
        maxLabelEl.textContent = `${cfg.maxMin}m`;
        knobEl.setAttribute("aria-valuemin", String(cfg.minMin));
        knobEl.setAttribute("aria-valuemax", String(cfg.maxMin));

        if (modeIconEl) {
            modeIconEl.setAttribute("data-lucide", cfg.icon);
            if (window.lucide) window.lucide.createIcons();
        }
    }

    function setRunningState(running) {
        isRunning = running;
        cardEl.classList.toggle("is-running", running);
        toggleSwitch.setAttribute("aria-checked", running ? "true" : "false");
    }

    function startTimer() {
        if (isRunning) return;
        if (remainingSeconds <= 0) remainingSeconds = totalSeconds;
        setRunningState(true);
        timerInterval = setInterval(() => {
            if (remainingSeconds > 0) {
                remainingSeconds--;
                renderArcAndReadout();
            } else {
                handleComplete();
            }
        }, 1000);
    }

    function pauseTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        setRunningState(false);
        renderArcAndReadout();
    }

    function resetTimer() {
        pauseTimer();
        totalSeconds = customMinutes[currentMode] * 60;
        remainingSeconds = totalSeconds;
        renderArcAndReadout();
    }

    function switchMode(mode) {
        pauseTimer();
        currentMode = mode;
        totalSeconds = customMinutes[mode] * 60;
        remainingSeconds = totalSeconds;
        applyModeUi();
        renderArcAndReadout();
    }

    function handleComplete() {
        pauseTimer();
        window.playChime?.("complete");
        if (currentMode === "focus") {
            completedRounds++;
            try { localStorage.setItem(STORAGE_ROUNDS_KEY, String(completedRounds)); } catch (_) {}
            updateRoundsDots();
            window.showToast?.("Focus complete! Time to recharge ☕", "check");
            switchMode(completedRounds % 4 === 0 ? "long" : "short");
        } else {
            window.showToast?.("Break finished! Ready to focus 🎯", "check");
            switchMode("focus");
        }
    }

    // Drag along the semicircle to customize session duration smoothly
    let isDragging = false;

    function updateFromPointer(clientX, clientY) {
        const rect = svgEl.getBoundingClientRect();
        const scaleX = 320 / rect.width;
        const scaleY = 205 / rect.height;
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;

        const dx = x - CX;
        const dy = CY - y;
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (deg < 0) deg = dx >= 0 ? 0 : 180;
        deg = Math.max(0, Math.min(180, deg));

        const frac = (START_DEG - deg) / (START_DEG - END_DEG);
        const cfg = MODES[currentMode];
        const nextMin = Math.round(cfg.minMin + frac * (cfg.maxMin - cfg.minMin));
        const clamped = Math.max(cfg.minMin, Math.min(cfg.maxMin, nextMin));

        if (clamped !== customMinutes[currentMode] || isRunning || remainingSeconds !== clamped * 60) {
            if (isRunning) pauseTimer();
            customMinutes[currentMode] = clamped;
            totalSeconds = clamped * 60;
            remainingSeconds = totalSeconds;
            if (isDragging) window.playChime?.("tick");
            renderArcAndReadout();
        }
    }

    function isNearArc(clientX, clientY) {
        const rect = svgEl.getBoundingClientRect();
        const scaleX = 320 / rect.width;
        const scaleY = 205 / rect.height;
        const x = (clientX - rect.left) * scaleX;
        const y = (clientY - rect.top) * scaleY;
        const dist = Math.hypot(x - CX, CY - y);
        return dist >= 78 && dist <= 148 && y <= CY + 20;
    }

    dialStage.addEventListener("pointerdown", (e) => {
        if (e.target.closest("#pomo-orb-btn")) return;
        if (!e.target.closest("#pomo-knob") && !isNearArc(e.clientX, e.clientY)) return;
        isDragging = true;
        dialStage.classList.add("is-dragging");
        dialStage.setPointerCapture?.(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
    });

    dialStage.addEventListener("pointermove", (e) => {
        if (!isDragging) return;
        updateFromPointer(e.clientX, e.clientY);
    });

    const endDrag = () => {
        if (!isDragging) return;
        isDragging = false;
        dialStage.classList.remove("is-dragging");
        window.playChime?.("tick");
    };

    dialStage.addEventListener("pointerup", endDrag);
    dialStage.addEventListener("pointercancel", endDrag);

    // Keyboard accessibility for the slider knob
    knobEl.addEventListener("keydown", (e) => {
        const cfg = MODES[currentMode];
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            if (isRunning) pauseTimer();
            customMinutes[currentMode] = Math.min(cfg.maxMin, customMinutes[currentMode] + 1);
            totalSeconds = remainingSeconds = customMinutes[currentMode] * 60;
            renderArcAndReadout();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            if (isRunning) pauseTimer();
            customMinutes[currentMode] = Math.max(cfg.minMin, customMinutes[currentMode] - 1);
            totalSeconds = remainingSeconds = customMinutes[currentMode] * 60;
            renderArcAndReadout();
        }
    });

    function toggleRun() {
        window.playChime?.("toggle");
        if (isRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    }

    toggleSwitch.addEventListener("click", toggleRun);
    orbBtn.addEventListener("click", toggleRun);

    modeBtn.addEventListener("click", () => {
        window.playChime?.("tick");
        const nextIdx = (MODE_ORDER.indexOf(currentMode) + 1) % MODE_ORDER.length;
        switchMode(MODE_ORDER[nextIdx]);
    });

    resetBtn.addEventListener("click", () => {
        window.playChime?.("reset");
        resetTimer();
    });

    // Initialize
    arcTrack.setAttribute("d", describeArc(CX, CY, R, START_DEG, END_DEG));
    buildScaleDots();
    applyModeUi();
    updateRoundsDots();
    renderArcAndReadout();
})();