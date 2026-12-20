(function () {
const STORAGE_KEY = "madwidgets-theme";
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
    return setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark", !lockedByUrl);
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
            playChime("pop");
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
            playChime("pop");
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
// WEB AUDIO SOUND SYNTHESIZER
// ==========================================
let audioCtx = null;
function playChime(type = "bell") {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!audioCtx) audioCtx = new AudioContext();
        if (audioCtx.state === "suspended") audioCtx.resume();

        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        if (type === "bell") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(659.25, now);
            osc.frequency.exponentialRampToValueAtTime(830.61, now + 0.15);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
            osc.start(now);
            osc.stop(now + 1.2);
        } else if (type === "tick") {
            osc.type = "triangle";
            osc.frequency.setValueAtTime(800, now);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
            osc.start(now);
            osc.stop(now + 0.04);
        } else if (type === "pop") {
            osc.type = "sine";
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        } else if (type === "complete") {
            [523.25, 659.25, 783.99].forEach((freq, idx) => {
                const subOsc = audioCtx.createOscillator();
                const subGain = audioCtx.createGain();
                subOsc.connect(subGain);
                subGain.connect(audioCtx.destination);
                subOsc.type = "sine";
                subOsc.frequency.setValueAtTime(freq, now + idx * 0.09);
                subGain.gain.setValueAtTime(0.15, now + idx * 0.09);
                subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
                subOsc.start(now + idx * 0.09);
                subOsc.stop(now + 1.2);
            });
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

    const themeBtn = toolbar.querySelector(".theme-toggle");
    if (themeBtn && !themeBtn.classList.contains("toolbar-btn")) {
        themeBtn.classList.add("toolbar-btn");
    }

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
});

// Expose globals for widgets
window.ACCENT_PRESETS = ACCENT_PRESETS;
window.getUrlParams = getUrlParams;
window.playChime = playChime;
window.showToast = showToast;
window.showConfirmModal = showConfirmModal;
window.showInputModal = showInputModal;
window.copyTextSafe = copyTextSafe;
window.copyNotionEmbedUrl = copyNotionEmbedUrl;
window.toggleTheme = toggleTheme;
})();
