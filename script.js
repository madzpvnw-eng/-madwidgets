const grid = document.getElementById("widget-grid");
const searchInput = document.getElementById("widget-search");
const count = document.getElementById("widget-count");
const emptyState = document.getElementById("empty-state");
let activeCategory = "all";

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
        case "pomodoro":
            return `<div class="preview-ring"><strong>25:00</strong><span class="mode-tag">FOCUS</span></div>`;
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
        case "weather":
            return `<div class="preview-weather"><strong>28°C</strong><span>Partly sunny · Jakarta</span></div>`;
        case "quote":
            return `<div class="preview-quote">“Make it simple, but significant.”<small>— Don Draper</small></div>`;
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
        case "age":
            return `<div class="preview-age"><strong>22 yrs</strong><span>8,036 days on Earth</span></div>`;
        case "date":
            return `<div class="preview-date"><strong>42 days</strong><span>until project release</span></div>`;
        case "timezone":
            return `<div class="preview-world"><div><strong>UTC+7</strong><span>Jakarta</span></div><div><strong>UTC+9</strong><span>Tokyo</span></div><div><strong>UTC+0</strong><span>London</span></div></div>`;
        case "prayer":
            return `<div class="preview-prayer"><strong>Maghrib 17:58</strong><span>Next prayer in 35m</span></div>`;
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
        const categoryMatch = activeCategory === "all" || widget.category === activeCategory;
        const queryMatch = !query || `${widget.title} ${widget.description} ${widget.label}`.toLowerCase().includes(query);
        return categoryMatch && queryMatch;
    });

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
    "weather": [
        { key: "city", label: "Default city", type: "text", placeholder: "e.g. Jakarta, Tokyo, London", default: "" }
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
    "day-calendar": [
        { key: "date", label: "Custom date (optional)", type: "date", default: "" },
        { key: "note", label: "Bottom caption", type: "text", placeholder: "e.g. Focus on what matters", default: "" }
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
        b.classList.toggle("active", b.dataset.canvas === studioState.canvas);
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
        if (studioState.theme === "transparent") studioState.canvas = "grid";
        syncStudioControls();
        updateStudioPreview(false);
    });
});

studioBackdrop.querySelectorAll("#studio-tone-controls button").forEach((btn) => {
    btn.addEventListener("click", () => {
        studioState.tone = btn.dataset.tone;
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
