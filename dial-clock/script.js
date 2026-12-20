(function () {
    const STORAGE_FMT_KEY = "madwidgets-dial-clock-format";
    const STORAGE_SEC_KEY = "madwidgets-dial-clock-sec";

    const dialGroup = document.getElementById("rdc-dial-group");
    const hhEl = document.getElementById("rdc-hh");
    const mmEl = document.getElementById("rdc-mm");
    const ssEl = document.getElementById("rdc-ss");
    const dotEl = document.getElementById("rdc-dot");
    const meridiemEl = document.getElementById("rdc-meridiem-text");
    const timePillBtn = document.getElementById("rdc-time-pill");
    const meridiemBtn = document.getElementById("rdc-meridiem");

    const params = new URLSearchParams(window.location.search);
    const paramFmt = (params.get("format") || "").toLowerCase();
    const paramSec = params.get("sec");

    let is24h = (paramFmt === "24h" || paramFmt === "12h")
        ? paramFmt === "24h"
        : localStorage.getItem(STORAGE_FMT_KEY) === "24h";

    let showSec = (paramSec === "1" || paramSec === "0")
        ? paramSec === "1"
        : localStorage.getItem(STORAGE_SEC_KEY) === "1";

    // Fixed needle direction in SVG clock degrees (0 = 12 o'clock up, 90 = right, 138 = lower-right diagonal)
    const TARGET_ANGLE = 138;
    const SVG_NS = "http://www.w3.org/2000/svg";

    function createSvgEl(tag, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        return el;
    }

    const numeralEls = {};

    // Build 12-hour rotating dial centered around (0, 0) (pivot translated to 102, 102)
    function buildDial() {
        dialGroup.innerHTML = "";
        const R_SPOKE_START = 18;
        const R_TICK_OUT = 158;
        const R_MAJOR_IN = 132;
        const R_MINOR_IN = 144;
        const R_NUM = 178;

        for (let h = 1; h <= 12; h++) {
            const hourAngle = (h % 12) * 30;
            const gHour = createSvgEl("g", { transform: `rotate(${hourAngle})` });

            // Ultra-subtle radial spoke line
            gHour.appendChild(createSvgEl("line", {
                x1: 0,
                y1: -R_SPOKE_START,
                x2: 0,
                y2: -R_MAJOR_IN + 6,
                class: "rdc-spoke"
            }));

            // Prominent pill-style major hour tick (signature lime-green outline with soft hollow core)
            gHour.appendChild(createSvgEl("line", {
                x1: 0,
                y1: -R_MAJOR_IN,
                x2: 0,
                y2: -R_TICK_OUT,
                class: "rdc-tick-major-outer"
            }));
            gHour.appendChild(createSvgEl("line", {
                x1: 0,
                y1: -(R_MAJOR_IN + 3),
                x2: 0,
                y2: -(R_TICK_OUT - 3),
                class: "rdc-tick-major-core"
            }));

            // Radial numeral sitting outside the ring, oriented outward along its spoke
            const text = createSvgEl("text", {
                x: 0,
                y: -R_NUM,
                class: "rdc-numeral"
            });
            text.textContent = String(h);
            numeralEls[h] = text;
            gHour.appendChild(text);

            dialGroup.appendChild(gHour);

            // 5 short minor ticks between each hour (10-minute intervals)
            for (let m = 1; m <= 5; m++) {
                const subAngle = hourAngle + m * 5;
                const gSub = createSvgEl("g", { transform: `rotate(${subAngle})` });
                gSub.appendChild(createSvgEl("line", {
                    x1: 0,
                    y1: -R_MINOR_IN,
                    x2: 0,
                    y2: -R_TICK_OUT,
                    class: "rdc-tick-minor"
                }));
                dialGroup.appendChild(gSub);
            }
        }
    }

    let lastPulseSec = -1;

    function updateClock() {
        const now = new Date();
        const rawH = now.getHours();
        const mins = now.getMinutes();
        const secs = now.getSeconds();
        const ms = now.getMilliseconds();

        // Digital pill
        const displayH = is24h ? rawH : (rawH % 12 || 12);
        hhEl.textContent = String(displayH).padStart(2, "0");
        mmEl.textContent = String(mins).padStart(2, "0");
        ssEl.textContent = String(secs).padStart(2, "0");
        ssEl.hidden = !showSec;

        // AM / PM / 24 badge
        if (is24h) {
            meridiemEl.textContent = "24";
            meridiemEl.style.fontSize = "11.5px";
        } else {
            meridiemEl.textContent = rawH >= 12 ? "P" : "A";
            meridiemEl.style.fontSize = "14px";
        }

        // Gentle breathing pulse on the orange dot each second
        if (secs !== lastPulseSec) {
            lastPulseSec = secs;
            dotEl.classList.toggle("is-dim", secs % 2 === 1);
        }

        // Highlight current 12h numeral
        const activeHour12 = rawH % 12 || 12;
        for (let h = 1; h <= 12; h++) {
            if (numeralEls[h]) {
                numeralEls[h].classList.toggle("is-current", h === activeHour12);
            }
        }

        // Smooth continuous rotation so current exact time sits directly under the fixed diagonal hand
        const hourFloat = (rawH % 12) + mins / 60 + (secs + ms / 1000) / 3600;
        const dialRotation = TARGET_ANGLE - hourFloat * 30;
        dialGroup.setAttribute("transform", `translate(102, 102) rotate(${dialRotation.toFixed(3)})`);
    }

    function tick() {
        updateClock();
        requestAnimationFrame(tick);
    }

    timePillBtn.addEventListener("click", () => {
        showSec = !showSec;
        try { localStorage.setItem(STORAGE_SEC_KEY, showSec ? "1" : "0"); } catch (_) {}
        window.playChime?.("toggle");
        updateClock();
        if (window.showToast) {
            window.showToast(showSec ? "Seconds shown" : "Seconds hidden", "clock");
        }
    });

    meridiemBtn.addEventListener("click", () => {
        is24h = !is24h;
        try { localStorage.setItem(STORAGE_FMT_KEY, is24h ? "24h" : "12h"); } catch (_) {}
        window.playChime?.("toggle");
        updateClock();
        if (window.showToast) {
            window.showToast(is24h ? "24-hour format" : "12-hour format", "clock-3");
        }
    });

    buildDial();
    tick();
})();
