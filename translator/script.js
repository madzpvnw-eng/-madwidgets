(function () {
    const STORAGE_KEY = "madwidgets-translator-v1";

    const LANGUAGES = [
        { code: "autodetect", name: "Auto Detect",       speech: null },
        { code: "id",    name: "Indonesian",             speech: "id-ID" },
        { code: "en",    name: "English",                speech: "en-US" },
        { code: "ja",    name: "Japanese",               speech: "ja-JP" },
        { code: "ko",    name: "Korean",                 speech: "ko-KR" },
        { code: "zh-CN", name: "Chinese (Simplified)",   speech: "zh-CN" },
        { code: "zh-TW", name: "Chinese (Traditional)",  speech: "zh-TW" },
        { code: "ar",    name: "Arabic",                 speech: "ar-SA" },
        { code: "ms",    name: "Malay",                  speech: "ms-MY" },
        { code: "su",    name: "Sundanese",              speech: "su-ID" },
        { code: "th",    name: "Thai",                   speech: "th-TH" },
        { code: "vi",    name: "Vietnamese",             speech: "vi-VN" },
        { code: "tl",    name: "Filipino",               speech: "fil-PH" },
        { code: "hi",    name: "Hindi",                  speech: "hi-IN" },
        { code: "fa",    name: "Persian",                speech: "fa-IR" },
        { code: "tr",    name: "Turkish",                speech: "tr-TR" },
        { code: "fr",    name: "French",                 speech: "fr-FR" },
        { code: "de",    name: "German",                 speech: "de-DE" },
        { code: "es",    name: "Spanish",                speech: "es-ES" },
        { code: "it",    name: "Italian",                speech: "it-IT" },
        { code: "pt",    name: "Portuguese",             speech: "pt-BR" },
        { code: "nl",    name: "Dutch",                  speech: "nl-NL" },
        { code: "ru",    name: "Russian",                speech: "ru-RU" },
        { code: "sv",    name: "Swedish",                speech: "sv-SE" },
        { code: "pl",    name: "Polish",                 speech: "pl-PL" },
        { code: "el",    name: "Greek",                  speech: "el-GR" },
        { code: "he",    name: "Hebrew",                 speech: "he-IL" },
        { code: "la",    name: "Latin",                  speech: "la" }
    ];
    const LANG_CODES = LANGUAGES.map((l) => l.code);
    const TARGET_CODES = LANG_CODES.filter((c) => c !== "autodetect");
    const LANG_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

    const AURAS = [
        { key: "sunset",   label: "Sunset",   grad: "linear-gradient(135deg,#D926A9,#F0936E)" },
        { key: "ocean",    label: "Ocean",    grad: "linear-gradient(135deg,#2563EB,#06B6D4)" },
        { key: "sage",     label: "Sage",     grad: "linear-gradient(135deg,#10B981,#A3C962)" },
        { key: "twilight", label: "Twilight", grad: "linear-gradient(135deg,#7C3AED,#F472B6)" },
        { key: "mono",     label: "Mono",     grad: "linear-gradient(135deg,#27272A,#A1A1AA)" }
    ];
    const AURA_KEYS = AURAS.map((a) => a.key);

    // DOM refs
    const cardEl = document.getElementById("tr-card");
    const settingsBtn = document.getElementById("tr-settings-btn");
    const fromSelect = document.getElementById("tr-from-select");
    const toSelect = document.getElementById("tr-to-select");
    const swapBtn = document.getElementById("tr-swap-btn");
    const sourceInput = document.getElementById("tr-source-input");
    const charCountEl = document.getElementById("tr-char-count");
    const detectedBadge = document.getElementById("tr-detected-badge");
    const speakSrcBtn = document.getElementById("tr-speak-src");
    const clearBtn = document.getElementById("tr-clear-btn");
    const goBtn = document.getElementById("tr-go-btn");
    const outputTextEl = document.getElementById("tr-output-text");
    const loadingEl = document.getElementById("tr-loading");
    const altRowEl = document.getElementById("tr-alt-row");
    const statusMsgEl = document.getElementById("tr-status-msg");
    const speakOutBtn = document.getElementById("tr-speak-out");
    const copyBtn = document.getElementById("tr-copy-btn");

    // Modal refs
    const settingsModal = document.getElementById("tr-settings-modal");
    const settingsClose = document.getElementById("tr-settings-close");
    const settingsDone = document.getElementById("tr-settings-done");
    const modalStyleSeg = document.getElementById("tr-modal-style-seg");
    const auraFieldEl = document.getElementById("tr-aura-field");
    const auraGridEl = document.getElementById("tr-aura-grid");
    const autoSegEl = document.getElementById("tr-auto-seg");

    // Populate language selects
    LANGUAGES.forEach((l) => {
        const opt = document.createElement("option");
        opt.value = l.code;
        opt.textContent = l.name;
        fromSelect.appendChild(opt);
    });
    LANGUAGES.filter((l) => l.code !== "autodetect").forEach((l) => {
        const opt = document.createElement("option");
        opt.value = l.code;
        opt.textContent = l.name;
        toSelect.appendChild(opt);
    });

    function loadStore() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    const params = new URLSearchParams(window.location.search);
    const paramFrom = params.get("from") || "";
    const paramTo = params.get("to") || "";
    const paramStyle = (params.get("style") || "").toLowerCase();
    const paramAura = (params.get("aura") || "").toLowerCase();

    const saved = loadStore();
    const store = {
        from: LANG_CODES.includes(paramFrom)
            ? paramFrom
            : (LANG_CODES.includes(saved.from) ? saved.from : "id"),
        to: TARGET_CODES.includes(paramTo)
            ? paramTo
            : (TARGET_CODES.includes(saved.to) ? saved.to : "en"),
        style: (paramStyle === "glass" || paramStyle === "minimal")
            ? paramStyle
            : (saved.style === "minimal" ? "minimal" : "glass"),
        aura: AURA_KEYS.includes(paramAura)
            ? paramAura
            : (AURA_KEYS.includes(saved.aura) ? saved.aura : "sunset"),
        auto: saved.auto !== false
    };

    function saveStore() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
        } catch (_) {}
    }

    let lastTranslated = "";
    let lastDetected = null;
    let swapAngle = 0;
    let debounceTimer = null;
    let activeController = null;

    function applyStyle(styleName, notify = false) {
        store.style = styleName === "minimal" ? "minimal" : "glass";
        cardEl.setAttribute("data-style", store.style);
        modalStyleSeg.querySelectorAll("button").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.style === store.style);
        });
        auraFieldEl.hidden = store.style !== "glass";
        saveStore();
        if (notify) window.playChime?.("toggle");
    }

    function applyAura(auraKey) {
        if (!AURA_KEYS.includes(auraKey)) return;
        store.aura = auraKey;
        cardEl.setAttribute("data-aura", auraKey);
        auraGridEl.querySelectorAll(".tr-aura-swatch").forEach((sw) => {
            sw.classList.toggle("active", sw.dataset.aura === auraKey);
        });
        saveStore();
    }

    function applyAuto(isAuto) {
        store.auto = Boolean(isAuto);
        autoSegEl.querySelectorAll("button").forEach((btn) => {
            btn.classList.toggle("active", (btn.dataset.auto === "1") === store.auto);
        });
        saveStore();
    }

    function updateSourceControls() {
        const len = sourceInput.value.length;
        charCountEl.textContent = `${len}/500`;
        const hasText = sourceInput.value.trim().length > 0;
        clearBtn.disabled = !hasText;
        speakSrcBtn.disabled = !hasText;
    }

    function setOutputPlaceholder() {
        lastTranslated = "";
        lastDetected = null;
        outputTextEl.textContent = "Translation appears here...";
        outputTextEl.className = "tr-output-text is-placeholder";
        loadingEl.hidden = true;
        altRowEl.hidden = true;
        altRowEl.innerHTML = "";
        detectedBadge.hidden = true;
        statusMsgEl.textContent = "";
        speakOutBtn.disabled = true;
        copyBtn.disabled = true;
    }

    function setLoading(isLoading) {
        loadingEl.hidden = !isLoading;
        outputTextEl.classList.toggle("is-loading", isLoading);
        if (isLoading) {
            statusMsgEl.textContent = "Translating...";
        }
    }

    function renderAlternatives(alts) {
        altRowEl.innerHTML = "";
        if (!Array.isArray(alts) || alts.length === 0) {
            altRowEl.hidden = true;
            return;
        }
        alts.slice(0, 2).forEach((cand) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "tr-alt-chip";
            btn.textContent = cand;
            btn.title = "Use this translation";
            btn.addEventListener("click", () => {
                lastTranslated = cand;
                outputTextEl.textContent = cand;
                window.playChime?.("tick");
            });
            altRowEl.appendChild(btn);
        });
        altRowEl.hidden = false;
    }

    async function fetchFromProxy(text, from, to, signal) {
        const url = `/api/translate?q=${encodeURIComponent(text)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
        const res = await fetch(url, { signal });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = new Error(data.error || "Translation failed.");
            err.status = res.status;
            throw err;
        }
        return data;
    }

    async function fetchDirectMyMemory(text, from, to, signal) {
        const apiUrl = new URL("https://api.mymemory.translated.net/get");
        apiUrl.searchParams.set("q", text);
        apiUrl.searchParams.set("langpair", `${from}|${to}`);
        const res = await fetch(apiUrl.toString(), { signal });
        if (!res.ok) throw new Error("Translation service unavailable.");
        const json = await res.json();
        const translatedText = typeof json.responseData?.translatedText === "string"
            ? json.responseData.translatedText
            : "";
        if (!translatedText) throw new Error("No translation returned.");
        return {
            translatedText,
            detectedLanguage: json.responseData?.detectedLanguage || null,
            alternatives: []
        };
    }

    async function runTranslate(playSound = false) {
        const text = sourceInput.value.trim();
        if (!text) {
            if (activeController) {
                activeController.abort();
                activeController = null;
            }
            setOutputPlaceholder();
            return;
        }

        const from = store.from;
        const to = store.to;
        if (from === to) {
            lastTranslated = text;
            outputTextEl.textContent = text;
            outputTextEl.className = "tr-output-text";
            altRowEl.hidden = true;
            statusMsgEl.textContent = "Same language";
            speakOutBtn.disabled = false;
            copyBtn.disabled = false;
            loadingEl.hidden = true;
            if (playSound) window.playChime?.("check");
            return;
        }

        if (activeController) {
            activeController.abort();
        }
        activeController = new AbortController();
        const { signal } = activeController;

        setLoading(true);
        altRowEl.hidden = true;

        try {
            let data;
            try {
                data = await fetchFromProxy(text, from, to, signal);
            } catch (proxyErr) {
                if (proxyErr.name === "AbortError") throw proxyErr;
                // Fallback to direct MyMemory only if backend endpoint doesn't exist (e.g. static host)
                if (proxyErr.status === 404 || proxyErr.status === 405 || !proxyErr.status) {
                    data = await fetchDirectMyMemory(text, from, to, signal);
                } else {
                    throw proxyErr;
                }
            }

            if (signal.aborted) return;

            lastTranslated = data.translatedText || "";
            lastDetected = data.detectedLanguage || null;

            outputTextEl.textContent = lastTranslated;
            outputTextEl.className = "tr-output-text";
            loadingEl.hidden = true;
            speakOutBtn.disabled = !lastTranslated;
            copyBtn.disabled = !lastTranslated;

            if (from === "autodetect" && lastDetected) {
                const detLabel = LANG_MAP[lastDetected]?.name || lastDetected.toUpperCase();
                detectedBadge.textContent = detLabel;
                detectedBadge.hidden = false;
            } else {
                detectedBadge.hidden = true;
            }

            renderAlternatives(data.alternatives);
            statusMsgEl.textContent = `${LANG_MAP[to]?.name || to}`;
            if (playSound) window.playChime?.("check");
        } catch (err) {
            if (err.name === "AbortError") return;
            loadingEl.hidden = true;
            outputTextEl.textContent = err.message || "Could not translate right now.";
            outputTextEl.className = "tr-output-text is-error";
            statusMsgEl.textContent = "";
            speakOutBtn.disabled = true;
            copyBtn.disabled = true;
            if (playSound) window.playChime?.("error");
        } finally {
            if (activeController && activeController.signal === signal) {
                activeController = null;
            }
        }
    }

    function scheduleAutoTranslate() {
        clearTimeout(debounceTimer);
        if (!sourceInput.value.trim()) {
            setOutputPlaceholder();
            return;
        }
        if (!store.auto) return;
        debounceTimer = setTimeout(() => {
            runTranslate(false);
        }, 450);
    }

    function speakText(text, langCode) {
        const clean = (text || "").trim();
        if (!clean) return;
        if (!("speechSynthesis" in window)) {
            window.showToast?.("Voice playback isn't supported in this browser.", "volume-x");
            window.playChime?.("error");
            return;
        }
        try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(clean);
            const targetCode = langCode === "autodetect" ? (lastDetected || "en") : langCode;
            utter.lang = LANG_MAP[targetCode]?.speech || targetCode || "en-US";
            utter.rate = 0.96;
            window.speechSynthesis.speak(utter);
            window.playChime?.("tap");
        } catch (_) {
            window.showToast?.("Unable to play audio.", "volume-x");
        }
    }

    // Build Aura swatches in settings modal
    AURAS.forEach((a) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tr-aura-swatch";
        btn.dataset.aura = a.key;
        btn.innerHTML = `<i style="--sw-grad:${a.grad}"></i><span>${a.label}</span>`;
        btn.addEventListener("click", () => {
            window.playChime?.("tick");
            applyAura(a.key);
        });
        auraGridEl.appendChild(btn);
    });

    function openModal(backdrop) {
        backdrop.hidden = false;
        backdrop.setAttribute("aria-hidden", "false");
        if (window.lucide) window.lucide.createIcons();
        window.playChime?.("tick");
        requestAnimationFrame(() => backdrop.classList.add("open"));
    }

    function closeModal(backdrop) {
        backdrop.classList.remove("open");
        setTimeout(() => {
            backdrop.hidden = true;
            backdrop.setAttribute("aria-hidden", "true");
        }, 180);
    }

    // Wire events
    fromSelect.addEventListener("change", () => {
        store.from = fromSelect.value;
        saveStore();
        window.playChime?.("tick");
        if (sourceInput.value.trim()) runTranslate(false);
    });

    toSelect.addEventListener("change", () => {
        store.to = toSelect.value;
        saveStore();
        window.playChime?.("tick");
        if (sourceInput.value.trim()) runTranslate(false);
    });

    swapBtn.addEventListener("click", () => {
        swapAngle += 180;
        swapBtn.style.transform = `rotate(${swapAngle}deg)`;
        const prevFrom = store.from === "autodetect"
            ? (TARGET_CODES.includes(lastDetected) ? lastDetected : (store.to === "en" ? "id" : "en"))
            : store.from;
        const prevTo = store.to;

        store.from = prevTo;
        store.to = prevFrom;
        fromSelect.value = store.from;
        toSelect.value = store.to;
        saveStore();

        if (lastTranslated) {
            sourceInput.value = lastTranslated;
            updateSourceControls();
            runTranslate(true);
        } else {
            window.playChime?.("toggle");
            if (sourceInput.value.trim()) runTranslate(false);
        }
    });

    sourceInput.addEventListener("input", () => {
        updateSourceControls();
        scheduleAutoTranslate();
    });

    sourceInput.addEventListener("keydown", (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            clearTimeout(debounceTimer);
            runTranslate(true);
        }
    });

    goBtn.addEventListener("click", () => {
        clearTimeout(debounceTimer);
        if (!sourceInput.value.trim()) {
            sourceInput.focus();
            window.playChime?.("tick");
            return;
        }
        runTranslate(true);
    });

    clearBtn.addEventListener("click", () => {
        clearTimeout(debounceTimer);
        if (activeController) {
            activeController.abort();
            activeController = null;
        }
        sourceInput.value = "";
        updateSourceControls();
        setOutputPlaceholder();
        sourceInput.focus();
        window.playChime?.("reset");
    });

    speakSrcBtn.addEventListener("click", () => speakText(sourceInput.value, store.from));
    speakOutBtn.addEventListener("click", () => speakText(lastTranslated, store.to));

    copyBtn.addEventListener("click", () => {
        if (!lastTranslated) return;
        window.copyTextSafe?.(lastTranslated, "Translation copied!");
    });

    // Settings Modal
    settingsBtn.addEventListener("click", () => openModal(settingsModal));
    settingsClose.addEventListener("click", () => closeModal(settingsModal));
    settingsDone.addEventListener("click", () => {
        window.playChime?.("tick");
        closeModal(settingsModal);
    });
    settingsModal.addEventListener("click", (e) => {
        if (e.target === settingsModal) closeModal(settingsModal);
    });
    modalStyleSeg.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => applyStyle(btn.dataset.style, true));
    });
    autoSegEl.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
            applyAuto(btn.dataset.auto === "1");
            window.playChime?.("tick");
        });
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !settingsModal.hidden) {
            closeModal(settingsModal);
        }
    });

    // Initialize
    fromSelect.value = store.from;
    toSelect.value = store.to;
    applyAura(store.aura);
    applyStyle(store.style, false);
    applyAuto(store.auto);
    updateSourceControls();
    setOutputPlaceholder();
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
})();
