const grid = document.getElementById("widget-grid");
const searchInput = document.getElementById("widget-search");
const count = document.getElementById("widget-count");
const emptyState = document.getElementById("empty-state");
let activeCategory = "all";
const DISABLED_CACHE_KEY = "madwidgets-disabled-v1";
let disabledWidgetSlugs = new Set();
try {
    const rawDisabled = sessionStorage.getItem(DISABLED_CACHE_KEY);
    if (rawDisabled) {
        const parsed = JSON.parse(rawDisabled);
        if (Array.isArray(parsed)) {
            disabledWidgetSlugs = new Set(parsed.filter((s) => typeof s === "string"));
        }
    }
} catch (_) {}

function updateTotalHeroBadge() {
    const enabledTotal = widgets.filter((w) => !disabledWidgetSlugs.has(getWidgetSlug(w))).length;
    const badgeEl = document.querySelector(".hero-badge");
    if (badgeEl) {
        badgeEl.innerHTML = `<i></i> ${enabledTotal} Aesthetic Notion Widget${enabledTotal === 1 ? "" : "s"} · Live & Embeddable`;
    }
}

window.setDisabledWidgets = function (slugs) {
    const list = Array.isArray(slugs) ? slugs.filter((s) => typeof s === "string") : [];
    disabledWidgetSlugs = new Set(list);
    try {
        sessionStorage.setItem(DISABLED_CACHE_KEY, JSON.stringify(list));
    } catch (_) {}
    updateTotalHeroBadge();
    renderWidgets();
};

function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        lucide.createIcons();
    }
}

function getLiveTimeStr() {
    const now = new Date();
    return now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function getWidgetSlug(widget) {
    return (widget.link || "").split("/")[0];
}

function previewMarkup(widget) {
    const timeStr = getLiveTimeStr();
    switch (widget.preview) {
        case "clock":
            return `<div class="preview-clock"><strong>${timeStr}</strong><span>Live Digital · Greeting</span></div>`;
        case "analog":
            return `<div class="preview-analog"><span class="hand hour"></span><span class="hand minute"></span><span class="hand second"></span><span class="pin"></span></div>`;
        case "countdown":
            return `<div class="preview-countdown"><b>12</b><b>08</b><b>41</b></div>`;
        case "stopwatch":
            return `<div class="preview-stopwatch"><strong>00:24.18</strong><span>LAP 03 · FASTEST</span></div>`;
        case "flip":
            return `<div class="preview-flip"><b>10</b><b>32</b></div>`;
        case "dial-clock": {
            const now = new Date();
            const hh = String(now.getHours() % 12 || 12).padStart(2, "0");
            const mm = String(now.getMinutes()).padStart(2, "0");
            const ap = now.getHours() >= 12 ? "P" : "A";
            return `<div class="preview-dial">
                <div class="pd-pill"><span class="pd-h">${hh}</span><span class="pd-m">${mm}</span><i></i></div>
                <span class="pd-ap">${ap}</span>
                <svg class="pd-arc" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
                    <g transform="translate(38,38)">
                        <line x1="0" y1="0" x2="34" y2="38" class="pd-hand"/>
                        <line x1="8" y1="9" x2="29" y2="32" class="pd-inlay"/>
                        <circle cx="0" cy="0" r="4" class="pd-hub"/>
                        <line x1="52" y1="24" x2="62" y2="29" class="pd-tick"/>
                        <line x1="40" y1="42" x2="48" y2="50" class="pd-tick"/>
                        <line x1="22" y1="53" x2="26" y2="63" class="pd-tick"/>
                    </g>
                </svg>
            </div>`;
        }
        case "pomodoro":
            return `<div class="preview-pomo">
                <div class="pp-head"><span>Deep Focus</span><i></i></div>
                <svg class="pp-arc" viewBox="0 0 120 72" xmlns="http://www.w3.org/2000/svg">
                    <path d="M 16 62 A 44 44 0 0 1 104 62" fill="none" class="pp-track"/>
                    <path d="M 16 62 A 44 44 0 0 1 56 18.2" fill="none" class="pp-fill"/>
                    <circle cx="56" cy="18.2" r="4" class="pp-knob"/>
                </svg>
                <div class="pp-orb"><strong>25</strong><small>:00</small></div>
            </div>`;
        case "progress":
            return `<div class="preview-progress"><strong>Year 2026 progress</strong><div><i></i></div><span>68% completed</span></div>`;
        case "streak":
            return `<div class="preview-streak"><strong>🔥 14</strong><span>days current streak</span></div>`;
        case "calendar":
            return `<div class="preview-calendar"><strong>December 2026</strong><div class="mini-days">M T W T F S S</div><div class="mini-grid">1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 <b>19</b></div></div>`;
        case "daycal": {
            const now = new Date();
            const mon = now.toLocaleDateString("en-US", { month: "long" });
            const day = now.getDate();
            const wd = now.toLocaleDateString("en-US", { weekday: "long" });
            return `<div class="preview-daycal"><span class="pdc-month">${mon}</span><strong class="pdc-day">${day}</strong><span class="pdc-note">${wd}</span></div>`;
        }
        case "clock-calendar": {
            const now = new Date();
            const mon = now.toLocaleDateString("en-US", { month: "short" });
            const yr = now.getFullYear();
            return `<div class="preview-cc">
                <div class="pcc-cal">
                    <strong>${mon}/${yr}</strong>
                    <div class="pcc-grid"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><b class="is-today">9</b><span>10</span><span>11</span><span>12</span><span>13</span><span>14</span></div>
                </div>
                <svg class="pcc-clock" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
                    <path d="M32 6 L46 10 L56 20 L58 32 L54 46 L44 56 L32 58 L18 54 L8 44 L6 32 L10 18 L20 8 Z" fill="#263241"/>
                    <line x1="32" y1="32" x2="32" y2="17" stroke="#D1E5FD" stroke-width="3.2" stroke-linecap="round"/>
                    <line x1="32" y1="32" x2="44" y2="39" stroke="#7A8694" stroke-width="3.4" stroke-linecap="round"/>
                    <line x1="32" y1="36" x2="21" y2="48" stroke="#F2D7DC" stroke-width="1.3" stroke-linecap="round"/>
                    <circle cx="32" cy="32" r="2.2" fill="#F2D7DC"/>
                </svg>
            </div>`;
        }
        case "aura-calendar": {
            const now = new Date();
            const mon = now.toLocaleDateString("en-US", { month: "long" });
            const day = now.getDate();
            const offsets = [-3, -2, -1, 0, 1, 2, 3];
            const arcDays = offsets.map((off) => {
                const d = new Date(now);
                d.setDate(now.getDate() + off);
                const wd = d.toLocaleDateString("en-US", { weekday: "short" });
                const num = d.getDate();
                const lift = Math.round(off * off * 1.15);
                return `<div class="pa-day${off === 0 ? " is-active" : ""}" style="transform:translateY(${lift}px)"><b>${wd}</b><span>${num}</span></div>`;
            }).join("");
            return `<div class="preview-aura">
                <i class="pa-glow"></i>
                <div class="pa-top">
                    <div class="pa-seg"><span class="active">Weekly</span><span>Monthly</span></div>
                    <i class="pa-gear"></i>
                </div>
                <div class="pa-title"><strong>${mon}</strong><span>${day}</span></div>
                <div class="pa-ribbon">${arcDays}</div>
            </div>`;
        }
        case "hijri-calendar":
            return `<div class="preview-hijri">
                <div class="phj-head">
                    <strong>Rajab</strong>
                    <span>1448 H / 2026</span>
                </div>
                <div class="phj-sheet">
                    <div class="phj-days"><span>A</span><span>S</span><span>S</span><span>R</span><span>K</span><span>J</span><span>S</span></div>
                    <div class="phj-grid">
                        <b></b><b></b><b>1</b><b>2</b><b class="is-sk sk-t">3</b><b>4</b><b>5</b>
                        <b>6</b><b class="is-sk">7</b><b>8</b><b>9</b><b class="is-sk sk-b">10</b><b>11</b><b>12</b>
                        <b class="is-ab ab-l">13</b><b class="is-ab ab-m">14</b><b class="is-ab ab-r">15</b><b>16</b><b>17</b><b>18</b><b class="is-ev">19</b>
                    </div>
                </div>
            </div>`;
        case "weather":
            return `<div class="preview-weather"><strong>28°C</strong><span>Partly sunny · Jakarta</span></div>`;
        case "weather-card":
            return `<div class="preview-wc">
                <div class="pwc-hero">
                    <span class="pwc-icon">
                        <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <radialGradient id="pwc_sun" cx="40%" cy="35%" r="60%">
                                    <stop offset="0%" stop-color="#FFE169"/>
                                    <stop offset="65%" stop-color="#FFA724"/>
                                    <stop offset="100%" stop-color="#F07210"/>
                                </radialGradient>
                                <linearGradient id="pwc_cl" x1="20%" y1="10%" x2="75%" y2="95%">
                                    <stop offset="0%" stop-color="#FFFFFF"/>
                                    <stop offset="70%" stop-color="#ECEEF1"/>
                                    <stop offset="100%" stop-color="#B9C0C8"/>
                                </linearGradient>
                            </defs>
                            <circle cx="37" cy="21" r="11.5" fill="url(#pwc_sun)"/>
                            <path d="M16 42h28a9.5 9.5 0 0 0 1.4-18.9A13.5 13.5 0 0 0 19.6 20a11 11 0 0 0-3.6 22Z" fill="url(#pwc_cl)"/>
                        </svg>
                    </span>
                    <div class="pwc-text">
                        <small>Tue, 11:56</small>
                        <strong>Cloudy 10°C</strong>
                        <span>Jakarta</span>
                    </div>
                </div>
                <div class="pwc-days">
                    <div class="is-hi"><b>Today</b><span>10°</span></div>
                    <div><b>Wed</b><span>11°</span></div>
                    <div><b>Thu</b><span>9°</span></div>
                    <div><b>Fri</b><span>12°</span></div>
                    <div><b>Sat</b><span>10°</span></div>
                </div>
            </div>`;
        case "weather-mood":
            return `<div class="preview-wm">
                <i class="pwm-glow"></i>
                <div class="pwm-top"><strong>28°</strong><span>AQI 28</span></div>
                <div class="pwm-city">Jakarta · Sunny</div>
                <div class="pwm-box">
                    <div><b>+1h</b><span>29°</span></div>
                    <div><b>+3h</b><span>27°</span></div>
                    <div><b>Tmrw</b><span>30°</span></div>
                </div>
            </div>`;
        case "quote":
            return `<div class="preview-quote">
                <svg class="pq-folder" viewBox="0 0 140 136" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M 10 22 L 86 22 L 91 15 L 118 15 L 123 22 L 130 22 L 130 112 L 10 112 Z" fill="none" stroke="#1D6A43" stroke-width="1"/>
                    <path d="M 10 102 L 42 102 L 47 96 L 72 96 L 77 102 L 130 102" fill="none" stroke="#1D6A43" stroke-width="0.9"/>
                    <path d="M 9 112 L 131 112 L 129 126 L 11 126 Z" fill="none" stroke="#1D6A43" stroke-width="1"/>
                </svg>
                <span class="pq-lbl">MY REMINDER TO...</span>
                <p>“Make it simple, but significant.”</p>
                <small>— Don Draper</small>
                <b class="pq-tab">SAVE THIS</b>
            </div>`;
        case "world":
            return `<div class="preview-world"><div><strong>Jakarta</strong><span>${timeStr}</span></div><div><strong>Tokyo</strong><span>+2h</span></div><div><strong>London</strong><span>-7h</span></div></div>`;
        case "day":
            return `<div class="preview-day"><strong>${timeStr}</strong><div><i></i></div><span>62% of today</span></div>`;
        case "habit":
            return `<div class="preview-habit"><strong>5 / 7</strong><span>days checked in</span></div>`;
        case "water":
            return `<div class="preview-water"><strong>6 / 8</strong><span>glasses · 1,500 ml</span></div>`;
        case "notes":
            return `<div class="preview-notes"><i data-lucide="sticky-note"></i><span>Quick ideas auto-saved...</span></div>`;
        case "words":
            return `<div class="preview-words"><strong>342</strong><span>words · 1.4 min read</span></div>`;
        case "case":
            return `<div class="preview-case"><b>Title Case</b><span>camelCase · snake_case</span></div>`;
        case "translator":
            return `<div class="preview-translator">
                <i class="ptr-glow"></i>
                <div class="ptr-pair"><span>ID</span><b>⇄</b><span>EN</span></div>
                <div class="ptr-box"><small>Halo dunia</small><strong>Hello world</strong></div>
            </div>`;
        case "age":
            return `<div class="preview-age"><strong>22 yrs</strong><span>8,036 days on Earth</span></div>`;
        case "date":
            return `<div class="preview-date"><strong>42 days</strong><span>until project release</span></div>`;
        case "timezone":
            return `<div class="preview-world"><div><strong>UTC+7</strong><span>Jakarta</span></div><div><strong>UTC+9</strong><span>Tokyo</span></div><div><strong>UTC+0</strong><span>London</span></div></div>`;
        case "prayer":
            return `<div class="preview-prayer"><strong>Maghrib 17:58</strong><span>Next prayer in 35m</span></div>`;
        case "pixel-pet":
            return `<div class="preview-pet">
                <div class="ppet-head"><strong>Mochi</strong><span>DAY 03</span></div>
                <svg class="ppet-cat" viewBox="0 0 16 14" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <rect x="2" y="1" width="2" height="3" fill="#171D15"/>
                    <rect x="10" y="1" width="2" height="3" fill="#171D15"/>
                    <rect x="3" y="2" width="1" height="2" fill="#D58A8A"/>
                    <rect x="10" y="2" width="1" height="2" fill="#D58A8A"/>
                    <rect x="2" y="4" width="10" height="5" fill="#171D15"/>
                    <rect x="1" y="5" width="12" height="3" fill="#171D15"/>
                    <rect x="4" y="6" width="2" height="2" fill="#E8B968"/>
                    <rect x="8" y="6" width="2" height="2" fill="#E8B968"/>
                    <rect x="5" y="6" width="1" height="1" fill="#171D15"/>
                    <rect x="8" y="6" width="1" height="1" fill="#171D15"/>
                    <rect x="3" y="9" width="8" height="4" fill="#171D15"/>
                    <rect x="4" y="12" width="2" height="1" fill="#2A3227"/>
                    <rect x="8" y="12" width="2" height="1" fill="#2A3227"/>
                    <rect x="11" y="10" width="2" height="2" fill="#171D15"/>
                    <rect x="13" y="7" width="2" height="4" fill="#171D15"/>
                </svg>
                <div class="ppet-mood">HAPPY</div>
            </div>`;
        default:
            return `<div class="preview-generic"><i data-lucide="${widget.icon}"></i></div>`;
    }
}

function createCard(widget) {
    const slug = getWidgetSlug(widget);
    const fullEmbedUrl = new URL(widget.link, window.location.href).href + "?embed=true";
    return `
        <div class="widget-card" data-name="${widget.title.toLowerCase()} ${widget.description.toLowerCase()}" data-category="${widget.category}">
            <a href="${widget.link}" class="preview-link" aria-label="Open ${widget.title}">
                <div class="preview">${previewMarkup(widget)}</div>
            </a>
            <div class="card-info">
                <div class="card-title-row">
                    <a href="${widget.link}" class="card-title-link"><h3>${widget.title}</h3></a>
                    <span class="tag">${widget.label}</span>
                </div>
                <p>${widget.description}</p>
                <div class="card-actions">
                    <a href="${widget.link}" class="open">Open <span>→</span></a>
                    <div class="card-actions-right">
                        <button type="button" class="customize-btn" data-slug="${slug}" title="Customize for Notion">
                            <i data-lucide="sliders-horizontal"></i>
                            <span>Customize</span>
                        </button>
                        <button type="button" class="quick-copy-btn" data-url="${fullEmbedUrl}" title="Copy Notion embed URL">
                            <i data-lucide="copy"></i>
                            <span>Copy</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderWidgets() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = widgets.filter((widget) => {
        if (disabledWidgetSlugs.has(getWidgetSlug(widget))) return false;
        const categoryMatch = activeCategory === "all" || widget.category === activeCategory;
        const queryMatch = !query || `${widget.title} ${widget.description} ${widget.label}`.toLowerCase().includes(query);
        return categoryMatch && queryMatch;
    });
    updateTotalHeroBadge();

    grid.innerHTML = filtered.map(createCard).join("");
    count.textContent = `${filtered.length} widget${filtered.length === 1 ? "" : "s"}`;
    emptyState.hidden = filtered.length !== 0;

    grid.querySelectorAll(".quick-copy-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.copyTextSafe?.(btn.dataset.url, "Notion embed URL copied!");
        });
    });

    grid.querySelectorAll(".customize-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            const found = widgets.find((w) => getWidgetSlug(w) === btn.dataset.slug);
            if (found) openStudio(found);
        });
    });

    refreshIcons();
}

document.querySelectorAll(".filter").forEach((button) => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".filter").forEach((item) => item.classList.remove("active"));
        button.classList.add("active");
        activeCategory = button.dataset.category;
        renderWidgets();
    });
});

searchInput.addEventListener("input", renderWidgets);

document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== searchInput && studioBackdrop.hidden) {
        event.preventDefault();
        searchInput.focus();
    }
    if (event.key === "Escape" && !studioBackdrop.hidden) {
        closeStudio();
    }
});

// ==========================================
// NOTION EMBED STUDIO
// ==========================================
const studioBackdrop = document.getElementById("embed-studio");
const studioTitle = document.getElementById("studio-title");
const studioSubtitle = document.getElementById("studio-subtitle");
const studioIcon = document.getElementById("studio-icon");
const studioClose = document.getElementById("studio-close");
const studioStage = document.getElementById("studio-stage");
const studioIframe = document.getElementById("studio-iframe");
const studioUrlInput = document.getElementById("studio-url-input");
const studioOpenLink = document.getElementById("studio-open-link");
const studioCopyBtn = document.getElementById("studio-copy-btn");
const studioResetBtn = document.getElementById("studio-reset-btn");
const studioToneGroup = document.getElementById("studio-tone-group");
const studioExtraGroup = document.getElementById("studio-extra-group");
const studioExtraFields = document.getElementById("studio-extra-fields");

const WIDGET_OPTION_SCHEMAS = {
    "clock": [
        { key: "format", label: "Time format", type: "select", options: [{ v: "24h", t: "24-hour" }, { v: "12h", t: "12-hour" }], default: "24h" },
        { key: "sec", label: "Seconds", type: "select", options: [{ v: "1", t: "Show seconds" }, { v: "0", t: "Hide seconds" }], default: "1" }
    ],
    "flip-clock": [
        { key: "format", label: "Time format", type: "select", options: [{ v: "24h", t: "24-hour" }, { v: "12h", t: "12-hour" }], default: "24h" },
        { key: "sec", label: "Seconds", type: "select", options: [{ v: "1", t: "Show seconds" }, { v: "0", t: "Hide seconds" }], default: "1" }
    ],
    "dial-clock": [
        { key: "format", label: "Time format", type: "select", options: [{ v: "12h", t: "12-hour (A/P)" }, { v: "24h", t: "24-hour" }], default: "12h" },
        { key: "sec", label: "Seconds", type: "select", options: [{ v: "0", t: "Hide seconds" }, { v: "1", t: "Show seconds" }], default: "0" }
    ],
    "pomodoro": [
        { key: "focus", label: "Focus (min)", type: "number", placeholder: "25", default: "25" },
        { key: "short", label: "Short break (min)", type: "number", placeholder: "5", default: "5" },
        { key: "long", label: "Long break (min)", type: "number", placeholder: "15", default: "15" }
    ],
    "weather": [
        { key: "city", label: "Default city", type: "text", placeholder: "e.g. Jakarta, Tokyo, London", default: "" }
    ],
    "weather-card": [
        { key: "city", label: "Default city", type: "text", placeholder: "e.g. Kyiv, Jakarta, Tokyo", default: "" },
        { key: "unit", label: "Temperature unit", type: "select", options: [{ v: "c", t: "Celsius (°C)" }, { v: "f", t: "Fahrenheit (°F)" }], default: "c" }
    ],
    "weather-mood": [
        { key: "city", label: "Default city", type: "text", placeholder: "e.g. Jakarta, Tokyo, London", default: "" },
        { key: "unit", label: "Temperature unit", type: "select", options: [{ v: "c", t: "Celsius (°C)" }, { v: "f", t: "Fahrenheit (°F)" }], default: "c" },
        { key: "mood", label: "Sky mood", type: "select", options: [
            { v: "auto", t: "Live weather" },
            { v: "sun", t: "Sunny" },
            { v: "rain", t: "Rain" },
            { v: "wind", t: "Windy" },
            { v: "cloud", t: "Cloudy" },
            { v: "snow", t: "Snow" },
            { v: "fog", t: "Fog" },
            { v: "storm", t: "Storm" },
            { v: "night", t: "Night" }
        ], default: "auto" }
    ],
    "prayer-time": [
        { key: "city", label: "City", type: "text", placeholder: "e.g. Jakarta, Bandung, London", default: "" }
    ],
    "countdown": [
        { key: "title", label: "Event title", type: "text", placeholder: "e.g. Launch Day", default: "" },
        { key: "target", label: "Target date", type: "date", default: "" }
    ],
    "progress-bar": [
        { key: "title", label: "Goal label", type: "text", placeholder: "e.g. Read 50 Books", default: "" },
        { key: "current", label: "Current", type: "number", placeholder: "28", default: "" },
        { key: "target", label: "Target", type: "number", placeholder: "50", default: "" }
    ],
    "streak-tracker": [
        { key: "habit", label: "Habit name", type: "text", placeholder: "e.g. Deep Work", default: "" }
    ],
    "quote": [
        { key: "note", label: "Paper style", type: "select", options: [
            { v: "cream", t: "Cream Folder" },
            { v: "yellow", t: "Butter Yellow Memo" },
            { v: "blue", t: "Powder Blue Memo" },
            { v: "amber", t: "Amber Folder" }
        ], default: "cream" }
    ],
    "day-calendar": [
        { key: "date", label: "Custom date (optional)", type: "date", default: "" },
        { key: "note", label: "Bottom caption", type: "text", placeholder: "e.g. Focus on what matters", default: "" }
    ],
    "clock-calendar": [
        { key: "style", label: "Style preset", type: "select", options: [
            { v: "outline", t: "Midnight Outline" },
            { v: "scallop", t: "Pastel Scallop" },
            { v: "octagon", t: "Teal Octagon" },
            { v: "plum", t: "Plum Classic" },
            { v: "mint", t: "Obsidian Mint" },
            { v: "notion", t: "Notion Adaptive" }
        ], default: "outline" },
        { key: "week", label: "Week starts on", type: "select", options: [
            { v: "sun", t: "Sunday" },
            { v: "mon", t: "Monday" }
        ], default: "sun" },
        { key: "sec", label: "Seconds indicator", type: "select", options: [
            { v: "1", t: "Show" },
            { v: "0", t: "Hide" }
        ], default: "1" }
    ],
    "aura-calendar": [
        { key: "view", label: "Default view", type: "select", options: [
            { v: "weekly", t: "Weekly arc" },
            { v: "monthly", t: "Monthly grid" }
        ], default: "weekly" },
        { key: "aura", label: "Aura theme", type: "select", options: [
            { v: "sunset", t: "Sunset" },
            { v: "ocean", t: "Ocean" },
            { v: "sage", t: "Sage" },
            { v: "twilight", t: "Twilight" },
            { v: "mono", t: "Mono" }
        ], default: "sunset" },
        { key: "week", label: "Week starts on", type: "select", options: [
            { v: "sun", t: "Sunday" },
            { v: "mon", t: "Monday" }
        ], default: "sun" }
    ],
    "hijri-calendar": [
        { key: "color", label: "Header color", type: "select", options: [
            { v: "teal", t: "Ocean Teal" },
            { v: "emerald", t: "Emerald" },
            { v: "indigo", t: "Indigo" },
            { v: "sand", t: "Warm Sand" }
        ], default: "teal" },
        { key: "legend", label: "Fasting legend", type: "select", options: [
            { v: "show", t: "Show legend" },
            { v: "hide", t: "Hide legend" }
        ], default: "show" }
    ],
    "pixel-pet": [
        { key: "name", label: "Pet name", type: "text", placeholder: "e.g. Mochi, Justin", default: "Mochi" },
        { key: "cat", label: "Coat color", type: "select", options: [
            { v: "black", t: "Black" },
            { v: "orange", t: "Orange" },
            { v: "white", t: "White" },
            { v: "gray", t: "Gray" },
            { v: "calico", t: "Calico" },
            { v: "lavender", t: "Lilac" }
        ], default: "black" },
        { key: "hat", label: "Hat", type: "select", options: [
            { v: "none", t: "None" },
            { v: "crown", t: "Crown" },
            { v: "beanie", t: "Beanie" },
            { v: "wizard", t: "Wizard" },
            { v: "sprout", t: "Sprout" },
            { v: "party", t: "Party" },
            { v: "bow", t: "Bow" }
        ], default: "none" },
        { key: "screen", label: "LCD theme", type: "select", options: [
            { v: "sage", t: "Sage LCD" },
            { v: "cream", t: "Cream" },
            { v: "dark", t: "Dark LCD" },
            { v: "auto", t: "Auto" }
        ], default: "sage" }
    ],
    "translator": [
        { key: "from", label: "Source language", type: "select", options: [
            { v: "autodetect", t: "Auto Detect" },
            { v: "id", t: "Indonesian" },
            { v: "en", t: "English" },
            { v: "ja", t: "Japanese" },
            { v: "ko", t: "Korean" },
            { v: "zh-CN", t: "Chinese (Simplified)" },
            { v: "zh-TW", t: "Chinese (Traditional)" },
            { v: "ar", t: "Arabic" },
            { v: "ms", t: "Malay" },
            { v: "su", t: "Sundanese" },
            { v: "th", t: "Thai" },
            { v: "vi", t: "Vietnamese" },
            { v: "tl", t: "Filipino" },
            { v: "hi", t: "Hindi" },
            { v: "fa", t: "Persian" },
            { v: "tr", t: "Turkish" },
            { v: "fr", t: "French" },
            { v: "de", t: "German" },
            { v: "es", t: "Spanish" },
            { v: "it", t: "Italian" },
            { v: "pt", t: "Portuguese" },
            { v: "nl", t: "Dutch" },
            { v: "ru", t: "Russian" },
            { v: "sv", t: "Swedish" },
            { v: "pl", t: "Polish" },
            { v: "el", t: "Greek" },
            { v: "he", t: "Hebrew" },
            { v: "la", t: "Latin" }
        ], default: "id" },
        { key: "to", label: "Target language", type: "select", options: [
            { v: "en", t: "English" },
            { v: "id", t: "Indonesian" },
            { v: "ja", t: "Japanese" },
            { v: "ko", t: "Korean" },
            { v: "zh-CN", t: "Chinese (Simplified)" },
            { v: "zh-TW", t: "Chinese (Traditional)" },
            { v: "ar", t: "Arabic" },
            { v: "ms", t: "Malay" },
            { v: "su", t: "Sundanese" },
            { v: "th", t: "Thai" },
            { v: "vi", t: "Vietnamese" },
            { v: "tl", t: "Filipino" },
            { v: "hi", t: "Hindi" },
            { v: "fa", t: "Persian" },
            { v: "tr", t: "Turkish" },
            { v: "fr", t: "French" },
            { v: "de", t: "German" },
            { v: "es", t: "Spanish" },
            { v: "it", t: "Italian" },
            { v: "pt", t: "Portuguese" },
            { v: "nl", t: "Dutch" },
            { v: "ru", t: "Russian" },
            { v: "sv", t: "Swedish" },
            { v: "pl", t: "Polish" },
            { v: "el", t: "Greek" },
            { v: "he", t: "Hebrew" },
            { v: "la", t: "Latin" }
        ], default: "en" },
        { key: "style", label: "Card style", type: "select", options: [
            { v: "glass", t: "Aura Glass" },
            { v: "minimal", t: "Minimal" }
        ], default: "glass" },
        { key: "aura", label: "Aura palette", type: "select", options: [
            { v: "sunset", t: "Sunset" },
            { v: "ocean", t: "Ocean" },
            { v: "sage", t: "Sage" },
            { v: "twilight", t: "Twilight" },
            { v: "mono", t: "Mono" }
        ], default: "sunset" }
    ]
};

let studioWidget = null;
let studioState = defaultStudioState();
let iframeUpdateTimer = null;

function defaultStudioState() {
    return {
        theme: "auto",
        tone: "auto",
        accent: "blue",
        card: "card",
        toolbar: "auto",
        canvas: document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light",
        width: "460",
        extra: {}
    };
}

function buildEmbedUrl(widget, state) {
    const url = new URL(widget.link, window.location.href);
    url.searchParams.set("embed", "true");
    if (state.theme && state.theme !== "auto") {
        url.searchParams.set("theme", state.theme);
    } else {
        url.searchParams.set("theme", "auto");
    }
    if (state.theme === "transparent" && state.tone && state.tone !== "auto") {
        url.searchParams.set("tone", state.tone);
    }
    if (state.accent && state.accent !== "blue") {
        url.searchParams.set("accent", state.accent);
    }
    if (state.card === "cardless") {
        url.searchParams.set("card", "cardless");
    }
    if (state.toolbar === "hide") {
        url.searchParams.set("toolbar", "hide");
    }
    Object.entries(state.extra || {}).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== "") {
            url.searchParams.set(k, String(v).trim());
        }
    });
    return url.toString();
}

function syncStudioControls() {
    studioBackdrop.querySelectorAll("#studio-theme-group button").forEach((b) => {
        b.classList.toggle("active", b.dataset.themeVal === studioState.theme);
    });
    studioToneGroup.hidden = studioState.theme !== "transparent";
    studioBackdrop.querySelectorAll("#studio-tone-controls button").forEach((b) => {
        b.classList.toggle("active", b.dataset.tone === studioState.tone);
    });
    studioBackdrop.querySelectorAll("#studio-accent-group .studio-swatch").forEach((b) => {
        b.classList.toggle("active", b.dataset.accent === studioState.accent);
    });
    studioBackdrop.querySelectorAll("#studio-card-group button").forEach((b) => {
        b.classList.toggle("active", b.dataset.card === studioState.card);
    });
    studioBackdrop.querySelectorAll("#studio-toolbar-group button").forEach((b) => {
        b.classList.toggle("active", b.dataset.toolbar === studioState.toolbar);
    });
    studioBackdrop.querySelectorAll("#studio-canvas-toggle button").forEach((b) => {
        const active = b.dataset.canvas === studioState.canvas || (b.dataset.canvas === "grid" && studioState.canvas === "grid-dark");
        b.classList.toggle("active", active);
    });
    studioBackdrop.querySelectorAll("#studio-width-toggle button").forEach((b) => {
        b.classList.toggle("active", b.dataset.width === studioState.width);
    });

    studioStage.className = `studio-stage canvas-${studioState.canvas}`;
    studioIframe.style.width = studioState.width === "100%" ? "100%" : `${studioState.width}px`;
}

function updateStudioPreview(debounce = false) {
    if (!studioWidget) return;
    const embedUrl = buildEmbedUrl(studioWidget, studioState);
    studioUrlInput.value = embedUrl;
    studioOpenLink.href = embedUrl;

    clearTimeout(iframeUpdateTimer);
    if (debounce) {
        iframeUpdateTimer = setTimeout(() => {
            studioIframe.src = embedUrl;
        }, 260);
    } else {
        studioIframe.src = embedUrl;
    }
}

function renderExtraFields(slug) {
    const schema = WIDGET_OPTION_SCHEMAS[slug];
    if (!schema || schema.length === 0) {
        studioExtraGroup.hidden = true;
        studioExtraFields.innerHTML = "";
        return;
    }

    studioExtraGroup.hidden = false;
    studioExtraFields.innerHTML = schema.map((f) => {
        const val = studioState.extra[f.key] ?? f.default ?? "";
        if (f.type === "select") {
            return `
                <div class="studio-field">
                    <label for="opt-${f.key}">${f.label}</label>
                    <select id="opt-${f.key}" data-key="${f.key}">
                        ${f.options.map((o) => `<option value="${o.v}" ${val === o.v ? "selected" : ""}>${o.t}</option>`).join("")}
                    </select>
                </div>
            `;
        }
        return `
            <div class="studio-field">
                <label for="opt-${f.key}">${f.label}</label>
                <input id="opt-${f.key}" data-key="${f.key}" type="${f.type}" value="${String(val).replace(/"/g, "&quot;")}" placeholder="${f.placeholder || ""}">
            </div>
        `;
    }).join("");

    studioExtraFields.querySelectorAll("input, select").forEach((el) => {
        const handler = () => {
            studioState.extra[el.dataset.key] = el.value;
            updateStudioPreview(el.tagName === "INPUT" && el.type !== "date");
        };
        el.addEventListener(el.tagName === "SELECT" || el.type === "date" ? "change" : "input", handler);
    });
}

function openStudio(widget) {
    studioWidget = widget;
    studioState = defaultStudioState();

    const slug = getWidgetSlug(widget);
    studioTitle.textContent = `${widget.title} — Embed Studio`;
    studioSubtitle.textContent = widget.description;
    studioIcon.innerHTML = `<i data-lucide="${widget.icon}"></i>`;

    // Initialize default extra values from schema
    const schema = WIDGET_OPTION_SCHEMAS[slug];
    if (schema) {
        schema.forEach((f) => {
            if (f.default !== undefined && f.default !== "") {
                studioState.extra[f.key] = f.default;
            }
        });
    }

    renderExtraFields(slug);
    syncStudioControls();
    updateStudioPreview(false);

    studioBackdrop.hidden = false;
    studioBackdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    refreshIcons();
    requestAnimationFrame(() => studioBackdrop.classList.add("open"));
}

function closeStudio() {
    studioBackdrop.classList.remove("open");
    document.body.style.overflow = "";
    setTimeout(() => {
        studioBackdrop.hidden = true;
        studioBackdrop.setAttribute("aria-hidden", "true");
        studioIframe.src = "about:blank";
        studioWidget = null;
    }, 200);
}

studioClose.addEventListener("click", closeStudio);
studioBackdrop.addEventListener("click", (e) => {
    if (e.target === studioBackdrop) closeStudio();
});

studioBackdrop.querySelectorAll("#studio-theme-group button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.theme = btn.dataset.themeVal;
        if (studioState.theme === "light") studioState.canvas = "light";
        if (studioState.theme === "dark") studioState.canvas = "dark";
        if (studioState.theme === "transparent") {
            studioState.canvas = studioState.tone === "dark" ? "grid-dark" : "grid";
        }
        syncStudioControls();
        updateStudioPreview(false);
    });
});

studioBackdrop.querySelectorAll("#studio-tone-controls button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.tone = btn.dataset.tone;
        if (studioState.theme === "transparent") {
            studioState.canvas = studioState.tone === "dark" ? "grid-dark" : "grid";
        }
        syncStudioControls();
        updateStudioPreview(false);
    });
});

studioBackdrop.querySelectorAll("#studio-accent-group .studio-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.accent = btn.dataset.accent;
        syncStudioControls();
        updateStudioPreview(false);
    });
});

studioBackdrop.querySelectorAll("#studio-card-group button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.card = btn.dataset.card;
        syncStudioControls();
        updateStudioPreview(false);
    });
});

studioBackdrop.querySelectorAll("#studio-toolbar-group button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.toolbar = btn.dataset.toolbar;
        syncStudioControls();
        updateStudioPreview(false);
    });
});

studioBackdrop.querySelectorAll("#studio-canvas-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.canvas = btn.dataset.canvas;
        syncStudioControls();
    });
});

studioBackdrop.querySelectorAll("#studio-width-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.width = btn.dataset.width;
        syncStudioControls();
    });
});

studioResetBtn.addEventListener("click", () => {
    if (!studioWidget) return;
    studioState = defaultStudioState();
    const slug = getWidgetSlug(studioWidget);
    renderExtraFields(slug);
    syncStudioControls();
    updateStudioPreview(false);
    window.showToast?.("Reset to defaults", "rotate-ccw");
});

studioCopyBtn.addEventListener("click", () => {
    if (studioUrlInput.value) {
        window.copyTextSafe?.(studioUrlInput.value, "Custom Notion embed URL copied!");
    }
});

studioUrlInput.addEventListener("click", () => {
    studioUrlInput.select();
});

// Update live time preview in cards every 30 seconds
setInterval(() => {
    const timeElements = document.querySelectorAll(".preview-clock strong, .preview-day strong");
    const newTime = getLiveTimeStr();
    timeElements.forEach((el) => {
        el.textContent = newTime;
    });
}, 30000);

renderWidgets();

// Deep link: ?customize=<widget-folder>
const customizeSlug = new URLSearchParams(window.location.search).get("customize");
if (customizeSlug) {
    const targetWidget = widgets.find((w) => getWidgetSlug(w).toLowerCase() === customizeSlug.toLowerCase());
    if (targetWidget) {
        openStudio(targetWidget);
    }
}
