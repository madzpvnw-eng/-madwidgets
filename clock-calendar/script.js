(function () {
    const STORAGE_STYLE_KEY = "madwidgets-cc-style";
    const STORAGE_WEEK_KEY = "madwidgets-cc-week";

    const cardEl = document.getElementById("cc-card");
    const styleBar = document.getElementById("cc-style-bar");
    const monthTitleEl = document.getElementById("cc-month-title");
    const weekdaysEl = document.getElementById("cc-weekdays");
    const daysEl = document.getElementById("cc-days");
    const prevBtn = document.getElementById("cc-prev");
    const nextBtn = document.getElementById("cc-next");
    const svgEl = document.getElementById("cc-clock-svg");
    const digitalTipEl = document.getElementById("cc-digital-tip");

    const STYLES = ["outline", "scallop", "octagon", "plum", "mint", "notion"];
    const SVG_NS = "http://www.w3.org/2000/svg";

    const params = new URLSearchParams(window.location.search);
    const paramStyle = (params.get("style") || "").toLowerCase();
    const paramWeek = (params.get("week") || "").toLowerCase();
    const paramSec = params.get("sec");

    let activeStyle = STYLES.includes(paramStyle)
        ? paramStyle
        : (STYLES.includes(localStorage.getItem(STORAGE_STYLE_KEY)) ? localStorage.getItem(STORAGE_STYLE_KEY) : "outline");

    let weekStart = (paramWeek === "mon" || paramWeek === "sun")
        ? paramWeek
        : (localStorage.getItem(STORAGE_WEEK_KEY) === "mon" ? "mon" : "sun");

    let showSec = paramSec === "0" ? false : (paramSec === "1" ? true : activeStyle !== "mint");

    const today = new Date();
    let viewYear = today.getFullYear();
    let viewMonth = today.getMonth();

    function svgElNew(tag, attrs = {}) {
        const el = document.createElementNS(SVG_NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
        return el;
    }

    // Build smooth 12-lobed wavy scalloped silhouette (like Pastel Scallop reference)
    function buildScallopPath(cx, cy, baseR, amp, lobes) {
        const steps = 240;
        let d = "";
        for (let i = 0; i <= steps; i++) {
            const theta = (i / steps) * Math.PI * 2;
            const r = baseR + Math.cos(theta * lobes) * amp;
            const x = cx + r * Math.cos(theta);
            const y = cy + r * Math.sin(theta);
            d += (i === 0 ? "M " : "L ") + `${x.toFixed(2)} ${y.toFixed(2)} `;
        }
        return d + "Z";
    }

    // Build rounded 8-sided octagon silhouette (like Teal Octagon reference)
    function buildRoundedOctagonPath(cx, cy, r, cornerRound = 0.22) {
        const sides = 8;
        const pts = [];
        for (let i = 0; i < sides; i++) {
            // Rotate by 22.5 deg so top edge is flat
            const a = ((i * 360) / sides - 90) * (Math.PI / 180);
            pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
        }
        let d = "";
        for (let i = 0; i < sides; i++) {
            const p0 = pts[(i - 1 + sides) % sides];
            const p1 = pts[i];
            const p2 = pts[(i + 1) % sides];
            const v1 = { x: p1.x + (p0.x - p1.x) * cornerRound, y: p1.y + (p0.y - p1.y) * cornerRound };
            const v2 = { x: p1.x + (p2.x - p1.x) * cornerRound, y: p1.y + (p2.y - p1.y) * cornerRound };
            d += (i === 0 ? `M ${v1.x.toFixed(2)} ${v1.y.toFixed(2)} ` : `L ${v1.x.toFixed(2)} ${v1.y.toFixed(2)} `);
            d += `Q ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} ${v2.x.toFixed(2)} ${v2.y.toFixed(2)} `;
        }
        return d + "Z";
    }

    // References to live hands updated on tick
    let handH = null;
    let handM = null;
    let handS = null;
    let dotS = null;

    function buildClockFace() {
        svgEl.innerHTML = "";
        handH = handM = handS = dotS = null;

        const CX = 110;
        const CY = 110;

        // 1. Optional Dial Face Shape
        if (activeStyle === "scallop") {
            svgEl.appendChild(svgElNew("path", {
                d: buildScallopPath(CX, CY, 94, 5.5, 12),
                fill: "var(--cc-face)"
            }));
        } else if (activeStyle === "octagon") {
            svgEl.appendChild(svgElNew("path", {
                d: buildRoundedOctagonPath(CX, CY, 99, 0.2),
                fill: "var(--cc-face)"
            }));
        } else if (activeStyle === "notion") {
            svgEl.appendChild(svgElNew("circle", {
                cx: CX,
                cy: CY,
                r: 95,
                fill: "var(--cc-face)",
                stroke: "var(--border)",
                "stroke-width": 1.2
            }));
        }

        // 2. Optional 60-tick precision ring (plum, mint, notion)
        if (activeStyle === "plum" || activeStyle === "mint" || activeStyle === "notion") {
            const R_OUT = activeStyle === "notion" ? 89 : 99;
            for (let i = 0; i < 60; i++) {
                const isMajor = i % 5 === 0;
                const ang = (i * 6 - 90) * (Math.PI / 180);
                const rIn = isMajor ? R_OUT - 9 : R_OUT - 5.5;
                svgEl.appendChild(svgElNew("line", {
                    x1: (CX + rIn * Math.cos(ang)).toFixed(2),
                    y1: (CY + rIn * Math.sin(ang)).toFixed(2),
                    x2: (CX + R_OUT * Math.cos(ang)).toFixed(2),
                    y2: (CY + R_OUT * Math.sin(ang)).toFixed(2),
                    stroke: isMajor ? "var(--cc-tick-maj)" : "var(--cc-tick-min)",
                    "stroke-width": isMajor ? 2.4 : 1.1,
                    "stroke-linecap": "round"
                }));
            }
        }

        // 3. Optional outer minute numerals for Scallop style (5..60)
        if (activeStyle === "scallop") {
            for (let i = 1; i <= 12; i++) {
                const minVal = i * 5;
                const ang = (i * 30 - 90) * (Math.PI / 180);
                const R_MIN = 81;
                const t = svgElNew("text", {
                    x: (CX + R_MIN * Math.cos(ang)).toFixed(2),
                    y: (CY + R_MIN * Math.sin(ang)).toFixed(2),
                    class: "cc-min-numeral"
                });
                t.textContent = String(minVal);
                svgEl.appendChild(t);

                // Tiny inner tick
                svgEl.appendChild(svgElNew("line", {
                    x1: (CX + 70 * Math.cos(ang)).toFixed(2),
                    y1: (CY + 70 * Math.sin(ang)).toFixed(2),
                    x2: (CX + 73.5 * Math.cos(ang)).toFixed(2),
                    y2: (CY + 73.5 * Math.sin(ang)).toFixed(2),
                    stroke: "var(--cc-min-num)",
                    "stroke-width": 1.3,
                    "stroke-linecap": "round"
                }));
            }
        }

        // 4. Hour Numerals (1..12)
        const R_NUM = activeStyle === "scallop"
            ? 57
            : (activeStyle === "plum" || activeStyle === "mint" ? 73 : (activeStyle === "notion" ? 67 : 80));
        const isOutlined = activeStyle === "outline" || activeStyle === "octagon";

        for (let h = 1; h <= 12; h++) {
            const ang = (h * 30 - 90) * (Math.PI / 180);
            const t = svgElNew("text", {
                x: (CX + R_NUM * Math.cos(ang)).toFixed(2),
                y: (CY + R_NUM * Math.sin(ang)).toFixed(2),
                class: "cc-numeral " + (isOutlined ? "is-outlined" : "is-solid")
            });
            if (activeStyle === "scallop") t.setAttribute("font-size", "13.5");
            if (activeStyle === "notion") t.setAttribute("font-size", "12.5");
            t.textContent = String(h);
            svgEl.appendChild(t);
        }

        // 5. Clock Hands Layer
        const isChunky = activeStyle === "outline" || activeStyle === "octagon" || activeStyle === "plum" || activeStyle === "mint";

        handH = svgElNew("line", {
            x1: CX,
            y1: CY,
            x2: CX,
            y2: CY - (activeStyle === "scallop" ? 44 : 46),
            stroke: "var(--cc-hand-h)",
            "stroke-width": isChunky ? (activeStyle === "outline" ? 13 : 10.5) : 6.5,
            "stroke-linecap": "round"
        });
        svgEl.appendChild(handH);

        handM = svgElNew("line", {
            x1: CX,
            y1: CY,
            x2: CX,
            y2: CY - (activeStyle === "scallop" ? 66 : (activeStyle === "plum" || activeStyle === "mint" ? 68 : 65)),
            stroke: "var(--cc-hand-m)",
            "stroke-width": activeStyle === "outline" ? 11.5 : (activeStyle === "plum" || activeStyle === "mint" ? 8 : 6.2),
            "stroke-linecap": "round"
        });
        svgEl.appendChild(handM);

        // Second indicator: orbiting glowing dot for Outline, slender sweeping hand for others
        if (activeStyle === "outline") {
            dotS = svgElNew("circle", {
                cx: CX,
                cy: CY - 96,
                r: 7.5,
                fill: "var(--cc-dot-s)"
            });
            svgEl.appendChild(dotS);
        } else {
            handS = svgElNew("line", {
                x1: CX,
                y1: CY + 12,
                x2: CX,
                y2: CY - (activeStyle === "scallop" ? 78 : 80),
                stroke: "var(--cc-hand-s)",
                "stroke-width": activeStyle === "plum" ? 2.6 : 1.9,
                "stroke-linecap": "round"
            });
            svgEl.appendChild(handS);
        }

        // Center pivot pin
        svgEl.appendChild(svgElNew("circle", {
            cx: CX,
            cy: CY,
            r: activeStyle === "outline" ? 5.5 : (activeStyle === "mint" ? 5 : 4),
            fill: "var(--cc-pin)"
        }));
    }

    function updateClockHands() {
        const now = new Date();
        const h = now.getHours() % 12;
        const m = now.getMinutes();
        const s = now.getSeconds();
        const ms = now.getMilliseconds();

        const secFloat = s + ms / 1000;
        const minFloat = m + secFloat / 60;
        const hrFloat = h + minFloat / 60;

        const degH = hrFloat * 30;
        const degM = minFloat * 6;
        const degS = secFloat * 6;

        if (handH) handH.setAttribute("transform", `rotate(${degH.toFixed(2)} 110 110)`);
        if (handM) handM.setAttribute("transform", `rotate(${degM.toFixed(2)} 110 110)`);

        if (dotS) {
            dotS.style.display = showSec ? "" : "none";
            if (showSec) {
                const rad = (degS - 90) * (Math.PI / 180);
                const r = 93;
                dotS.setAttribute("cx", (110 + r * Math.cos(rad)).toFixed(2));
                dotS.setAttribute("cy", (110 + r * Math.sin(rad)).toFixed(2));
            }
        }
        if (handS) {
            handS.style.display = showSec ? "" : "none";
            if (showSec) {
                handS.setAttribute("transform", `rotate(${degS.toFixed(2)} 110 110)`);
            }
        }

        digitalTipEl.textContent = now.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: showSec ? "2-digit" : undefined,
            hour12: false
        });
    }

    function renderCalendar() {
        const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", { month: "long" });
        monthTitleEl.textContent = `${monthName}/${viewYear}`;

        const dayLabels = weekStart === "mon"
            ? ["Mon.", "Tue.", "Wed.", "Thu.", "Fri.", "Sat.", "Sun."]
            : ["Sun.", "Mon.", "Tue.", "Wed.", "Thu.", "Fri.", "Sat."];

        weekdaysEl.innerHTML = dayLabels.map((l) => `<span>${l}</span>`).join("");

        const firstDay = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
        const leadingBlanks = weekStart === "mon" ? (firstDay + 6) % 7 : firstDay;
        const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

        const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();
        let html = "";
        for (let b = 0; b < leadingBlanks; b++) {
            html += `<span class="cc-day" aria-hidden="true"></span>`;
        }
        for (let d = 1; d <= totalDays; d++) {
            const isToday = isCurrentMonth && d === today.getDate();
            html += `<span class="cc-day${isToday ? " is-today" : ""}">${d}</span>`;
        }
        daysEl.innerHTML = html;
    }

    function applyStyle(styleName, save = true) {
        if (!STYLES.includes(styleName)) return;
        activeStyle = styleName;
        cardEl.setAttribute("data-style", styleName);
        if (save) {
            try { localStorage.setItem(STORAGE_STYLE_KEY, styleName); } catch (_) {}
        }
        if (paramSec === null) {
            showSec = styleName !== "mint";
        }
        styleBar.querySelectorAll(".cc-swatch").forEach((sw) => {
            sw.classList.toggle("active", sw.dataset.style === styleName);
        });
        buildClockFace();
        updateClockHands();
    }

    styleBar.querySelectorAll(".cc-swatch").forEach((sw) => {
        sw.addEventListener("click", () => {
            window.playChime?.("toggle");
            applyStyle(sw.dataset.style, true);
        });
    });

    prevBtn.addEventListener("click", () => {
        window.playChime?.("tick");
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        renderCalendar();
    });

    nextBtn.addEventListener("click", () => {
        window.playChime?.("tick");
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        renderCalendar();
    });

    monthTitleEl.addEventListener("click", () => {
        window.playChime?.("check");
        viewYear = today.getFullYear();
        viewMonth = today.getMonth();
        renderCalendar();
    });

    function tick() {
        updateClockHands();
        requestAnimationFrame(tick);
    }

    applyStyle(activeStyle, false);
    renderCalendar();
    tick();
    if (window.lucide) window.lucide.createIcons();
})();
