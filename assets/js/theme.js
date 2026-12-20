(function () {
const STORAGE_KEY = "madwidgets-theme";
const SOUND_STORAGE_KEY = "madwidgets-sfx";
const DEFAULT_THEME = "light";

const ACCENT_PRESETS = {
    blue:    { label: "Notion Blue", hex: "#2783DE", soft: "rgba(39, 131, 222, 0.12)", glow: "rgba(39, 131, 222, 0.28)" },
    mono:    { label: "Monochrome",  hex: null,      soft: "rgba(128, 128, 128, 0.12)", glow: "rgba(128, 128, 128, 0.22)" },
    indigo:  { label: "Indigo",      hex: "#6366F1", soft: "rgba(99, 102, 241, 0.12)", glow: "rgba(99, 102, 241, 0.28)" },
    emerald: { label: "Emerald",     hex: "#10B981", soft: "rgba(16, 185, 129, 0.12)", glow: "rgba(16, 185, 129, 0.28)" },
    amber:   { label: "Amber",       hex: "#D97706", soft: "rgba(217, 119, 6, 0.12)",  glow: "rgba(217, 119, 6, 0.28)" },
    rose:    { label: "Rose",        hex: "#E11D48", soft: "rgba(225, 29, 72, 0.12)",  glow: "rgba(225, 29, 72, 0.28)" },
    purple:  { label: "Purple",      hex: "#9333EA", soft: "rgba(147, 51, 234, 0.12)", glow: "rgba(147, 51, 234, 0.28)" }
};

function getUrlParams() {
    return new URLSearchParams(window.location.search);
}

function getSystemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getTheme() {
    const params = getUrlParams();
    const urlTheme = (params.get("theme") || "").toLowerCase();
    if (urlTheme === "light" || urlTheme === "dark") return urlTheme;
    if (urlTheme === "auto") return getSystemTheme();
    if (urlTheme === "transparent") {
        const tone = (params.get("tone") || "").toLowerCase();
        if (tone === "light" || tone === "dark") return tone;
        return getSystemTheme();
    }

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return getSystemTheme() || DEFAULT_THEME;
}

function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyAccent(accentKey) {
    const root = document.documentElement;
    if (!accentKey) {
        root.removeAttribute("data-accent");
        root.style.removeProperty("--accent");
        root.style.removeProperty("--accent-soft");
        root.style.removeProperty("--accent-glow");
        return;
    }

    const key = accentKey.toLowerCase();
    if (key === "mono") {
        root.setAttribute("data-accent", "mono");
        root.style.setProperty("--accent", "var(--text)");
        root.style.setProperty("--accent-soft", "rgba(128, 128, 128, 0.12)");
        root.style.setProperty("--accent-glow", "rgba(128, 128, 128, 0.2)");
        return;
    }

    if (ACCENT_PRESETS[key] && ACCENT_PRESETS[key].hex) {
        const preset = ACCENT_PRESETS[key];
        root.setAttribute("data-accent", key);
        root.style.setProperty("--accent", preset.hex);
        root.style.setProperty("--accent-soft", preset.soft);
        root.style.setProperty("--accent-glow", preset.glow);
        return;
    }

    if (/^[0-9a-f]{6}$/i.test(key)) {
        const hex = `#${key.toUpperCase()}`;
        root.setAttribute("data-accent", "custom");
        root.style.setProperty("--accent", hex);
        root.style.setProperty("--accent-soft", hexToRgba(hex, 0.14));
        root.style.setProperty("--accent-glow", hexToRgba(hex, 0.28));
    }
}

function applyAppearanceFromUrl() {
    const params = getUrlParams();
    const urlTheme = (params.get("theme") || "").toLowerCase();
    const urlBg = (params.get("bg") || "").toLowerCase();
    const isTransparent = urlTheme === "transparent" || urlBg === "transparent";

    if (isTransparent) {
        document.documentElement.setAttribute("data-bg", "transparent");
    } else {
        document.documentElement.removeAttribute("data-bg");
    }

    const accent = params.get("accent");
    if (accent) applyAccent(accent);

    const applyBodyAttrs = () => {
        if (!document.body) return;
        const cardParam = (params.get("card") || "").toLowerCase();
        if (cardParam === "cardless") {
            document.body.setAttribute("data-card", "cardless");
        } else {
            document.body.removeAttribute("data-card");
        }

        const toolbarParam = (params.get("toolbar") || "").toLowerCase();
        if (toolbarParam === "hide") {
            document.body.setAttribute("data-toolbar", "hide");
        } else {
            document.body.removeAttribute("data-toolbar");
        }

        if (isTransparent) {
            document.body.setAttribute("data-bg", "transparent");
        } else {
            document.body.removeAttribute("data-bg");
        }
    };

    if (document.body) {
        applyBodyAttrs();
    } else {
        document.addEventListener("DOMContentLoaded", applyBodyAttrs, { once: true });
    }
}

function updateThemeButtons(theme) {
    document.querySelectorAll(".theme-toggle").forEach((button) => {
        const isDark = theme === "dark";
        const icon = isDark ? "sun" : "moon";
        button.innerHTML = window.lucide
            ? `<i data-lucide="${icon}" aria-hidden="true"></i>`
            : (isDark ? "☼" : "☾");
        button.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
        button.setAttribute("title", isDark ? "Light theme" : "Dark theme");
    });
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
}

function setTheme(theme, persist = true) {
    const safeTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", safeTheme);
    document.documentElement.style.colorScheme = safeTheme;
    if (persist) {
        try {
            localStorage.setItem(STORAGE_KEY, safeTheme);
        } catch (_) {}
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", safeTheme === "dark" ? "#191919" : "#FFFFFF");
    updateThemeButtons(safeTheme);
    return safeTheme;
}

function toggleTheme() {
    const params = getUrlParams();
    const lockedByUrl = params.get("theme") === "light" || params.get("theme") === "dark";
    const next = setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark", !lockedByUrl);
    playChime("toggle");
    return next;
}

// ==========================================
// SOUND PREFERENCE STATE & TOGGLE BUTTONS
// ==========================================
function isSoundEnabled() {
    const params = getUrlParams();
    const urlSound = (params.get("sound") || "").toLowerCase();
    const urlMute = (params.get("mute") || "").toLowerCase();
    if (urlSound === "0" || urlSound === "off" || urlSound === "false" || urlMute === "1" || urlMute === "true") {
        return false;
    }
    if (urlSound === "1" || urlSound === "on" || urlSound === "true") {
        return true;
    }
    try {
        const saved = localStorage.getItem(SOUND_STORAGE_KEY);
        if (saved === "0" || saved === "off") return false;
        if (saved === "1" || saved === "on") return true;
    } catch (_) {}
    return true;
}

function updateSoundButtons(enabled = isSoundEnabled()) {
    document.querySelectorAll(".sound-toggle").forEach((button) => {
        const icon = enabled ? "volume-2" : "volume-x";
        button.innerHTML = window.lucide
            ? `<i data-lucide="${icon}" aria-hidden="true"></i>`
            : (enabled ? "♪" : "✕");
        button.classList.toggle("is-muted", !enabled);
        button.setAttribute("aria-pressed", enabled ? "true" : "false");
        button.setAttribute("aria-label", enabled ? "Mute sound effects" : "Enable sound effects");
        button.setAttribute("title", enabled ? "Sound on" : "Sound off");
    });
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
}

function setSoundEnabled(enabled, persist = true) {
    const safe = Boolean(enabled);
    if (persist) {
        try {
            localStorage.setItem(SOUND_STORAGE_KEY, safe ? "on" : "off");
        } catch (_) {}
    }
    updateSoundButtons(safe);
    return safe;
}

function toggleSound() {
    const next = setSoundEnabled(!isSoundEnabled(), true);
    if (next) {
        playChime("toggle", true);
    }
    return next;
}

// ==========================================
// TOAST HELPER
// ==========================================
function showToast(message, icon = "check") {
    let toast = document.getElementById("notion-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "notion-toast";
        toast.className = "notion-toast";
        document.body.appendChild(toast);
    }
    const iconHtml = window.lucide
        ? `<i data-lucide="${icon}"></i>`
        : "✓";
    toast.innerHTML = `${iconHtml}<span>${message}</span>`;
    if (window.lucide) window.lucide.createIcons();
    toast.classList.add("show");

    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// ==========================================
// REUSABLE INLINE MODALS (NO NATIVE POPUPS)
// ==========================================
function closeModalBackdrop(backdrop, done) {
    backdrop.classList.remove("open");
    setTimeout(() => {
        backdrop.remove();
        done();
    }, 180);
}

function showConfirmModal({ title = "Confirm action", message = "", confirmText = "Confirm", cancelText = "Cancel", danger = false } = {}) {
    return new Promise((resolve) => {
        const backdrop = document.createElement("div");
        backdrop.className = "mw-modal-backdrop";
        backdrop.innerHTML = `
            <div class="mw-modal" role="dialog" aria-modal="true" aria-label="${title}">
                <div class="mw-modal-header">
                    <h3 class="mw-modal-title">${title}</h3>
                    <button type="button" class="mw-modal-close" aria-label="Close">
                        ${window.lucide ? '<i data-lucide="x"></i>' : '✕'}
                    </button>
                </div>
                ${message ? `<p class="mw-modal-message">${message}</p>` : ""}
                <div class="mw-modal-actions">
                    <button type="button" class="mw-btn mw-btn-secondary" data-action="cancel">${cancelText}</button>
                    <button type="button" class="mw-btn ${danger ? "mw-btn-danger" : "mw-btn-primary"}" data-action="confirm">${confirmText}</button>
                </div>
            </div>
        `;
        document.body.appendChild(backdrop);
        if (window.lucide) window.lucide.createIcons();

        let settled = false;
        const finish = (val) => {
            if (settled) return;
            settled = true;
            document.removeEventListener("keydown", onKey);
            closeModalBackdrop(backdrop, () => resolve(val));
        };

        const onKey = (e) => {
            if (e.key === "Escape") finish(false);
            if (e.key === "Enter") finish(true);
        };

        backdrop.addEventListener("click", (e) => {
            if (e.target === backdrop) finish(false);
        });
        backdrop.querySelector(".mw-modal-close").addEventListener("click", () => finish(false));
        backdrop.querySelector('[data-action="cancel"]').addEventListener("click", () => finish(false));
        backdrop.querySelector('[data-action="confirm"]').addEventListener("click", () => finish(true));
        document.addEventListener("keydown", onKey);

        requestAnimationFrame(() => backdrop.classList.add("open"));
        backdrop.querySelector('[data-action="confirm"]').focus();
    });
}

function showInputModal({
    title = "Edit",
    message = "",
    fields = [],
    chips = [],
    submitText = "Save",
    cancelText = "Cancel",
    readonly = false,
    validate = null
} = {}) {
    return new Promise((resolve) => {
        const backdrop = document.createElement("div");
        backdrop.className = "mw-modal-backdrop";

        const fieldsHtml = fields.map((f, idx) => {
            const inputId = `mw-field-${Date.now()}-${idx}`;
            const escapedVal = String(f.value ?? "").replace(/"/g, "&quot;");
            if (f.type === "textarea") {
                return `
                    <div class="mw-modal-field">
                        ${f.label ? `<label for="${inputId}">${f.label}</label>` : ""}
                        <textarea id="${inputId}" name="${f.name}" placeholder="${f.placeholder || ""}" ${readonly ? "readonly" : ""}>${String(f.value ?? "").replace(/</g, "&lt;")}</textarea>
                    </div>
                `;
            }
            return `
                <div class="mw-modal-field">
                    ${f.label ? `<label for="${inputId}">${f.label}</label>` : ""}
                    <input
                        id="${inputId}"
                        name="${f.name}"
                        type="${f.type || "text"}"
                        value="${escapedVal}"
                        placeholder="${f.placeholder || ""}"
                        ${f.min !== undefined ? `min="${f.min}"` : ""}
                        ${f.max !== undefined ? `max="${f.max}"` : ""}
                        ${readonly ? "readonly" : ""}
                    >
                </div>
            `;
        }).join("");

        const chipsHtml = chips.length > 0
            ? `<div class="mw-modal-chips">${chips.map((c) => `<button type="button" class="mw-modal-chip" data-chip="${c}">${c}</button>`).join("")}</div>`
            : "";

        backdrop.innerHTML = `
            <div class="mw-modal" role="dialog" aria-modal="true" aria-label="${title}">
                <div class="mw-modal-header">
                    <h3 class="mw-modal-title">${title}</h3>
                    <button type="button" class="mw-modal-close" aria-label="Close">
                        ${window.lucide ? '<i data-lucide="x"></i>' : '✕'}
                    </button>
                </div>
                ${message ? `<p class="mw-modal-message">${message}</p>` : ""}
                <form class="mw-modal-form">
                    <div class="mw-modal-fields">
                        ${fieldsHtml}
                        ${chipsHtml}
                    </div>
                    <p class="mw-modal-error" hidden></p>
                    <div class="mw-modal-actions">
                        ${cancelText ? `<button type="button" class="mw-btn mw-btn-secondary" data-action="cancel">${cancelText}</button>` : ""}
                        <button type="submit" class="mw-btn mw-btn-primary">${submitText}</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(backdrop);
        if (window.lucide) window.lucide.createIcons();

        const form = backdrop.querySelector(".mw-modal-form");
        const errorEl = backdrop.querySelector(".mw-modal-error");
        const firstInput = backdrop.querySelector("input, textarea");

        let settled = false;
        const finish = (val) => {
            if (settled) return;
            settled = true;
            document.removeEventListener("keydown", onKey);
            closeModalBackdrop(backdrop, () => resolve(val));
        };

        const onKey = (e) => {
            if (e.key === "Escape") finish(null);
        };

        backdrop.addEventListener("click", (e) => {
            if (e.target === backdrop) finish(null);
        });
        backdrop.querySelector(".mw-modal-close").addEventListener("click", () => finish(null));
        const cancelBtn = backdrop.querySelector('[data-action="cancel"]');
        if (cancelBtn) cancelBtn.addEventListener("click", () => finish(null));
        document.addEventListener("keydown", onKey);

        backdrop.querySelectorAll(".mw-modal-chip").forEach((chip) => {
            chip.addEventListener("click", () => {
                if (firstInput) {
                    firstInput.value = chip.dataset.chip;
                    firstInput.focus();
                }
            });
        });

        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const values = {};
            fields.forEach((f) => {
                const el = form.elements[f.name];
                if (el) values[f.name] = el.value;
            });
            if (typeof validate === "function") {
                const errMsg = validate(values);
                if (errMsg) {
                    errorEl.textContent = errMsg;
                    errorEl.hidden = false;
                    playChime("error");
                    return;
                }
            }
            errorEl.hidden = true;
            finish(values);
        });

        requestAnimationFrame(() => backdrop.classList.add("open"));
        if (firstInput) {
            setTimeout(() => {
                firstInput.focus();
                if (firstInput.select) firstInput.select();
            }, 60);
        }
    });
}

// ==========================================
// SAFE CLIPBOARD COPY (NO NATIVE PROMPT)
// ==========================================
async function copyTextSafe(text, successMessage = "Copied to clipboard!") {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
            showToast(successMessage, "check");
            playChime("success");
            return true;
        }
    } catch (_) {}

    try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (ok) {
            showToast(successMessage, "check");
            playChime("success");
            return true;
        }
    } catch (_) {}

    await showInputModal({
        title: "Copy text",
        message: "Select and copy the value below.",
        fields: [{ name: "value", value: text, type: text.length > 80 ? "textarea" : "text" }],
        submitText: "Done",
        cancelText: "",
        readonly: true
    });
    return false;
}

// ==========================================
// WEB AUDIO MICRO-SFX SYNTHESIZER
// Subtle, calm, low-pass filtered tones with smooth envelopes
// ==========================================
let audioCtx = null;
let sfxMaster = null;
let lastSfxTime = Object.create(null);

function ensureAudioGraph() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    if (!audioCtx) {
        audioCtx = new AudioContext();
        const filter = audioCtx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 2600;
        filter.Q.value = 0.7;

        const master = audioCtx.createGain();
        master.gain.value = 0.85;

        filter.connect(master);
        master.connect(audioCtx.destination);
        sfxMaster = filter;
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function playTone(ctx, dest, { type = "sine", fStart, fEnd = null, delay = 0, attack = 0.005, duration = 0.12, peak = 0.05 }) {
    const t0 = ctx.currentTime + delay;
    const tEnd = t0 + Math.max(duration, attack + 0.015);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(fStart, t0);
    if (fEnd && fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(fEnd, tEnd);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(tEnd + 0.02);
}

function playChime(type = "bell", force = false) {
    try {
        if (!force && !isSoundEnabled()) return;

        // Lightweight anti-spam throttle for rapid taps/drags
        const nowMs = Date.now();
        const minGap = type === "tick" || type === "tap" ? 32 : 45;
        if (lastSfxTime[type] && nowMs - lastSfxTime[type] < minGap) return;
        lastSfxTime[type] = nowMs;

        const ctx = ensureAudioGraph();
        if (!ctx || !sfxMaster) return;

        switch (type) {
            case "tick":
            case "tap":
                playTone(ctx, sfxMaster, { type: "triangle", fStart: 780, fEnd: 420, attack: 0.002, duration: 0.032, peak: 0.042 });
                break;

            case "toggle":
                playTone(ctx, sfxMaster, { type: "sine", fStart: 500, fEnd: 720, attack: 0.003, duration: 0.055, peak: 0.048 });
                break;

            case "check":
                playTone(ctx, sfxMaster, { type: "sine", fStart: 587.33, fEnd: 587.33, delay: 0, attack: 0.004, duration: 0.14, peak: 0.05 });
                playTone(ctx, sfxMaster, { type: "sine", fStart: 880, fEnd: 880, delay: 0.042, attack: 0.004, duration: 0.19, peak: 0.046 });
                break;

            case "pop":
                playTone(ctx, sfxMaster, { type: "sine", fStart: 460, fEnd: 780, attack: 0.004, duration: 0.12, peak: 0.055 });
                break;

            case "pet":
                playTone(ctx, sfxMaster, { type: "triangle", fStart: 640, fEnd: 880, delay: 0, attack: 0.005, duration: 0.09, peak: 0.042 });
                playTone(ctx, sfxMaster, { type: "sine", fStart: 820, fEnd: 1046.5, delay: 0.055, attack: 0.005, duration: 0.13, peak: 0.038 });
                break;

            case "reset":
                playTone(ctx, sfxMaster, { type: "sine", fStart: 440, fEnd: 293.66, attack: 0.004, duration: 0.095, peak: 0.04 });
                break;

            case "error":
                playTone(ctx, sfxMaster, { type: "triangle", fStart: 220, fEnd: 165, attack: 0.005, duration: 0.13, peak: 0.046 });
                break;

            case "bell":
                playTone(ctx, sfxMaster, { type: "sine", fStart: 659.25, fEnd: 659.25, delay: 0, attack: 0.008, duration: 0.85, peak: 0.068 });
                playTone(ctx, sfxMaster, { type: "sine", fStart: 987.77, fEnd: 987.77, delay: 0.02, attack: 0.008, duration: 0.6, peak: 0.028 });
                break;

            case "success":
                [523.25, 659.25, 783.99].forEach((freq, idx) => {
                    playTone(ctx, sfxMaster, {
                        type: "sine",
                        fStart: freq,
                        delay: idx * 0.055,
                        attack: 0.006,
                        duration: 0.42,
                        peak: idx === 2 ? 0.052 : 0.044
                    });
                });
                break;

            case "complete":
                [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
                    playTone(ctx, sfxMaster, {
                        type: "sine",
                        fStart: freq,
                        delay: idx * 0.085,
                        attack: 0.01,
                        duration: 1.15,
                        peak: idx === 3 ? 0.05 : 0.058
                    });
                });
                break;

            default:
                playTone(ctx, sfxMaster, { type: "sine", fStart: 660, fEnd: 660, attack: 0.005, duration: 0.16, peak: 0.048 });
                break;
        }
    } catch (_) {}
}

// ==========================================
// COPY NOTION EMBED URL HELPER
// ==========================================
function copyNotionEmbedUrl() {
    const url = new URL(window.location.href);
    url.searchParams.set("embed", "true");
    copyTextSafe(url.toString(), "Copied Notion embed link!");
}

// ==========================================
// TOOLBAR ENHANCER
// ==========================================
function detectWidgetSlug() {
    const parts = window.location.pathname.split("/").filter(Boolean);
    if (parts.length >= 2 && parts[parts.length - 1].endsWith(".html")) {
        return parts[parts.length - 2];
    }
    return parts[parts.length - 1] || "";
}

function enhanceToolbar() {
    const toolbar = document.querySelector(".widget-toolbar");
    if (!toolbar) return;

    const urlParams = getUrlParams();
    if (urlParams.get("embed") === "true") {
        document.body.classList.add("is-embedded");
    }

    const rightSide = toolbar.querySelector(".widget-toolbar-right") || toolbar;
    const isEmbedded = document.body.classList.contains("is-embedded");

    // Add Customize link button in standalone view
    if (!isEmbedded && !toolbar.querySelector(".customize-embed-btn")) {
        const slug = detectWidgetSlug();
        const customBtn = document.createElement("a");
        customBtn.className = "toolbar-btn customize-embed-btn";
        customBtn.href = `../index.html?customize=${encodeURIComponent(slug)}`;
        customBtn.title = "Open in Notion Embed Studio";
        customBtn.innerHTML = window.lucide
            ? `<i data-lucide="sliders-horizontal"></i><span class="label-text">Customize</span>`
            : `⚙ <span class="label-text">Customize</span>`;
        const copyBtn = toolbar.querySelector(".copy-embed-btn");
        if (copyBtn && copyBtn.parentNode) {
            copyBtn.parentNode.insertBefore(customBtn, copyBtn);
        } else {
            rightSide.insertBefore(customBtn, rightSide.firstChild);
        }
    }

    // Ensure Copy Embed button exists
    if (!toolbar.querySelector(".copy-embed-btn")) {
        const copyBtn = document.createElement("button");
        copyBtn.className = "toolbar-btn copy-embed-btn";
        copyBtn.title = "Copy Notion embed URL";
        copyBtn.innerHTML = window.lucide
            ? `<i data-lucide="share-2"></i><span class="label-text">Copy Embed</span>`
            : `🔗 <span class="label-text">Copy Embed</span>`;
        copyBtn.addEventListener("click", copyNotionEmbedUrl);

        const themeBtn = toolbar.querySelector(".theme-toggle");
        if (themeBtn && themeBtn.parentNode) {
            themeBtn.parentNode.insertBefore(copyBtn, themeBtn);
        } else {
            rightSide.appendChild(copyBtn);
        }
    }

    // Add subtle Sound Toggle button right before Theme Toggle
    if (!toolbar.querySelector(".sound-toggle")) {
        const soundBtn = document.createElement("button");
        soundBtn.type = "button";
        soundBtn.className = "toolbar-btn sound-toggle";
        soundBtn.dataset.sfxBound = "1";
        soundBtn.addEventListener("click", toggleSound);
        const themeBtnRef = toolbar.querySelector(".theme-toggle");
        if (themeBtnRef && themeBtnRef.parentNode) {
            themeBtnRef.parentNode.insertBefore(soundBtn, themeBtnRef);
        } else {
            rightSide.appendChild(soundBtn);
        }
    }

    const themeBtn = toolbar.querySelector(".theme-toggle");
    if (themeBtn && !themeBtn.classList.contains("toolbar-btn")) {
        themeBtn.classList.add("toolbar-btn");
    }
    updateSoundButtons();

    const backLink = toolbar.querySelector(".widget-toolbar-left a");
    if (backLink) {
        if (!backLink.classList.contains("toolbar-btn")) backLink.classList.add("toolbar-btn");
        backLink.title = "Return to MadWidgets";
        backLink.innerHTML = `<img src="../assets/img/logo.png?v=2" class="toolbar-brand-icon" alt="" width="14" height="14"><span class="label-text">Widgets</span>`;
    }

    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
}

// Initial theme + URL appearance apply
applyAppearanceFromUrl();
setTheme(getTheme(), false);

// Follow OS theme changes when ?theme=auto or ?theme=transparent&tone=auto
if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = () => {
        const p = getUrlParams();
        const t = (p.get("theme") || "").toLowerCase();
        const tone = (p.get("tone") || "").toLowerCase();
        if (t === "auto" || (t === "transparent" && (!tone || tone === "auto"))) {
            setTheme(mq.matches ? "dark" : "light", false);
        }
    };
    if (mq.addEventListener) mq.addEventListener("change", onSchemeChange);
}

document.addEventListener("DOMContentLoaded", () => {
    updateThemeButtons(document.documentElement.getAttribute("data-theme") || getTheme());
    document.querySelectorAll(".theme-toggle").forEach((button) => {
        button.addEventListener("click", toggleTheme);
    });
    enhanceToolbar();
    updateSoundButtons();
    document.querySelectorAll(".sound-toggle").forEach((button) => {
        if (!button.dataset.sfxBound) {
            button.dataset.sfxBound = "1";
            button.addEventListener("click", toggleSound);
        }
    });

    // Subtle delegated micro-feedback for catalog, studio, modal & tab controls
    document.addEventListener("click", (e) => {
        const target = e.target;
        if (!target || !target.closest) return;
        if (target.closest(".sound-toggle, .theme-toggle")) return;
        if (target.closest(".filter, .studio-seg button, .studio-swatch, .suggest-cats button, .adm-tabs button, .mw-modal-chip, .mw-modal-close, .mw-modal-actions [data-action=\"cancel\"], #studio-close, #suggest-close, #suggest-cancel, #open-suggest-btn, .customize-btn")) {
            playChime("tick");
        } else if (target.closest("#studio-reset-btn")) {
            playChime("reset");
        }
    });
});

// Expose globals for widgets
window.ACCENT_PRESETS = ACCENT_PRESETS;
window.getUrlParams = getUrlParams;
window.playChime = playChime;
window.isSoundEnabled = isSoundEnabled;
window.setSoundEnabled = setSoundEnabled;
window.toggleSound = toggleSound;
window.showToast = showToast;
window.showConfirmModal = showConfirmModal;
window.showInputModal = showInputModal;
window.copyTextSafe = copyTextSafe;
window.copyNotionEmbedUrl = copyNotionEmbedUrl;
window.toggleTheme = toggleTheme;
})();
