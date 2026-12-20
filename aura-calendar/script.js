(function () {
    const STORAGE_KEY = "madwidgets-aura-cal-v1";

    const cardEl = document.getElementById("ac-card");
    const segBtns = cardEl.querySelectorAll(".ac-seg-btn");
    const settingsBtn = document.getElementById("ac-settings-btn");
    const heroMonthSlot = document.getElementById("ac-hero-month-slot");
    const heroNumSlot = document.getElementById("ac-hero-num-slot");
    const todayBtn = document.getElementById("ac-today-btn");
    const monthNavEl = document.getElementById("ac-month-nav");
    const prevBtn = document.getElementById("ac-prev-btn");
    const nextBtn = document.getElementById("ac-next-btn");

    const weeklyViewEl = document.getElementById("ac-weekly-view");
    const weekPrevBtn = document.getElementById("ac-week-prev");
    const weekNextBtn = document.getElementById("ac-week-next");
    const arcDaysEl = document.getElementById("ac-arc-days");

    const monthlyViewEl = document.getElementById("ac-monthly-view");
    const weekdaysEl = document.getElementById("ac-weekdays");
    const monthGridEl = document.getElementById("ac-month-grid");

    // Settings modal
    const settingsModal = document.getElementById("ac-settings-modal");
    const settingsClose = document.getElementById("ac-settings-close");
    const settingsDone = document.getElementById("ac-settings-done");
    const jumpTodayBtn = document.getElementById("ac-jump-today");
    const auraGridEl = document.getElementById("ac-aura-grid");
    const weekStartSegEl = document.getElementById("ac-weekstart-seg");

    const AURAS = [
        { key: "sunset",   label: "Sunset",   grad: "linear-gradient(135deg,#D926A9,#F0936E)" },
        { key: "ocean",    label: "Ocean",    grad: "linear-gradient(135deg,#2563EB,#06B6D4)" },
        { key: "sage",     label: "Sage",     grad: "linear-gradient(135deg,#10B981,#A3C962)" },
        { key: "twilight", label: "Twilight", grad: "linear-gradient(135deg,#7C3AED,#F472B6)" },
        { key: "mono",     label: "Mono",     grad: "linear-gradient(135deg,#27272A,#A1A1AA)" }
    ];
    const AURA_KEYS = AURAS.map((a) => a.key);
    const WD_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const ARC_OFFSETS_Y = [16, 6, 1, 0, 1, 6, 16];

    const params = new URLSearchParams(window.location.search);
    const paramView = (params.get("view") || "").toLowerCase();
    const paramAura = (params.get("aura") || "").toLowerCase();
    const paramWeek = (params.get("week") || "").toLowerCase();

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

    const saved = loadStore();
    let store = {
        view: (paramView === "weekly" || paramView === "monthly")
            ? paramView
            : (saved.view === "monthly" ? "monthly" : "weekly"),
        aura: AURA_KEYS.includes(paramAura)
            ? paramAura
            : (AURA_KEYS.includes(saved.aura) ? saved.aura : "sunset"),
        weekStart: (paramWeek === "mon" || paramWeek === "sun")
            ? paramWeek
            : (saved.weekStart === "mon" ? "mon" : "sun")
    };

    function saveStore() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
        } catch (_) {}
    }

    function isSameDay(a, b) {
        return a.getFullYear() === b.getFullYear()
            && a.getMonth() === b.getMonth()
            && a.getDate() === b.getDate();
    }

    function addDays(base, delta) {
        const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
        d.setDate(d.getDate() + delta);
        return d;
    }

    function compareDates(a, b) {
        const da = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
        const db = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
        return da === db ? 0 : (da > db ? 1 : -1);
    }

    const today = new Date();
    let selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let viewYear = selectedDate.getFullYear();
    let viewMonth = selectedDate.getMonth();

    let lastHeroMonth = "";
    let lastHeroNum = "";
    let isFirstRender = true;

    function applyAura(auraKey) {
        if (!AURA_KEYS.includes(auraKey)) return;
        store.aura = auraKey;
        cardEl.setAttribute("data-aura", auraKey);
        auraGridEl.querySelectorAll(".ac-aura-swatch").forEach((sw) => {
            sw.classList.toggle("active", sw.dataset.aura === auraKey);
        });
        saveStore();
    }

    function applyView(viewName, notify = false) {
        const prevView = store.view;
        store.view = viewName === "monthly" ? "monthly" : "weekly";
        cardEl.setAttribute("data-view", store.view);
        segBtns.forEach((btn) => {
            const active = btn.dataset.view === store.view;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        weeklyViewEl.hidden = store.view !== "weekly";
        monthlyViewEl.hidden = store.view !== "monthly";
        monthNavEl.hidden = store.view !== "monthly";
        if (store.view === "monthly") {
            viewYear = selectedDate.getFullYear();
            viewMonth = selectedDate.getMonth();
        }
        saveStore();
        if (notify) window.playChime?.("toggle");
        const dir = isFirstRender ? 0 : (prevView === "weekly" && store.view === "monthly" ? 1 : -1);
        render({ dir, animateGrid: !isFirstRender });
    }

    // Smooth vertical scroll-roll text transition
    function rollSlotText(slotEl, newText, dir, isTabular) {
        const prevNodes = slotEl.querySelectorAll(".ac-roll-curr, .ac-roll-ghost");
        const currentEl = slotEl.querySelector(".ac-roll-curr");
        const oldText = currentEl ? currentEl.textContent : "";

        if (isFirstRender || dir === 0 || oldText === newText) {
            slotEl.innerHTML = "";
            const span = document.createElement("span");
            span.className = "ac-roll-curr";
            if (isTabular) span.setAttribute("data-tabular", "");
            span.textContent = newText;
            slotEl.appendChild(span);
            return;
        }

        // Clean any previous lingering ghosts
        prevNodes.forEach((n) => {
            if (n !== currentEl) n.remove();
        });

        const outClass = dir > 0 ? "ac-roll-out-up" : "ac-roll-out-down";
        const inClass = dir > 0 ? "ac-roll-in-up" : "ac-roll-in-down";

        if (currentEl) {
            currentEl.classList.remove("ac-roll-curr", "ac-roll-in-up", "ac-roll-in-down");
            currentEl.classList.add("ac-roll-ghost", outClass);
            currentEl.setAttribute("aria-hidden", "true");
            currentEl.addEventListener("animationend", () => currentEl.remove(), { once: true });
            setTimeout(() => currentEl.remove(), 420);
        }

        const nextEl = document.createElement("span");
        nextEl.className = `ac-roll-curr ${inClass}`;
        if (isTabular) nextEl.setAttribute("data-tabular", "");
        nextEl.textContent = newText;
        slotEl.appendChild(nextEl);
        nextEl.addEventListener("animationend", () => {
            nextEl.classList.remove(inClass);
        }, { once: true });
    }

    function triggerSlide(el, dir) {
        el.classList.remove("is-slide-next", "is-slide-prev");
        if (!dir || isFirstRender) return;
        // Force reflow so rapid consecutive clicks/scrolls replay smoothly
        void el.offsetWidth;
        el.classList.add(dir > 0 ? "is-slide-next" : "is-slide-prev");
    }

    function renderHero(dir) {
        let nextMonth;
        let nextNum;
        if (store.view === "weekly") {
            nextMonth = selectedDate.toLocaleDateString("en-US", { month: "long" });
            nextNum = String(selectedDate.getDate());
        } else {
            const d = new Date(viewYear, viewMonth, 1);
            nextMonth = d.toLocaleDateString("en-US", { month: "long" });
            nextNum = String(viewYear);
        }

        if (nextMonth !== lastHeroMonth) {
            rollSlotText(heroMonthSlot, nextMonth, dir, false);
            lastHeroMonth = nextMonth;
        }
        if (nextNum !== lastHeroNum) {
            rollSlotText(heroNumSlot, nextNum, dir, true);
            lastHeroNum = nextNum;
        }
    }

    function renderWeeklyArc(dir) {
        arcDaysEl.innerHTML = "";
        for (let i = -3; i <= 3; i++) {
            const d = addDays(selectedDate, i);
            const idx = i + 3;
            const selected = i === 0;
            const isToday = isSameDay(d, today);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ac-arc-day"
                + (selected ? " is-selected" : "")
                + (isToday ? " is-today" : "");
            btn.style.setProperty("--arc-y", `${ARC_OFFSETS_Y[idx]}px`);
            btn.setAttribute("role", "option");
            btn.setAttribute("aria-selected", selected ? "true" : "false");
            btn.setAttribute("aria-label", d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }));

            btn.innerHTML = `
                <span class="ac-arc-wd">${WD_SHORT[d.getDay()]}</span>
                <span class="ac-arc-num">${d.getDate()}</span>
            `;

            btn.addEventListener("click", () => {
                if (selected) return;
                const moveDir = i > 0 ? 1 : -1;
                selectDate(d, moveDir);
            });
            arcDaysEl.appendChild(btn);
        }
        triggerSlide(arcDaysEl, dir);
    }

    function renderMonthlyGrid(dir, animateGrid, popSelected) {
        const order = store.weekStart === "mon"
            ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        weekdaysEl.innerHTML = order.map((w) => `<span>${w}</span>`).join("");

        const first = new Date(viewYear, viewMonth, 1);
        const startOffset = store.weekStart === "mon" ? (first.getDay() + 6) % 7 : first.getDay();
        const startDate = addDays(first, -startOffset);
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

        monthGridEl.innerHTML = "";
        for (let i = 0; i < totalCells; i++) {
            const d = addDays(startDate, i);
            const inMonth = d.getMonth() === viewMonth;
            const selected = isSameDay(d, selectedDate);
            const isToday = isSameDay(d, today);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ac-mcell"
                + (!inMonth ? " is-other" : "")
                + (selected ? " is-selected" : "")
                + (selected && popSelected ? " is-pop" : "")
                + (isToday ? " is-today" : "");
            btn.textContent = String(d.getDate());
            btn.addEventListener("click", () => {
                const moveDir = compareDates(d, selectedDate);
                const changedMonth = d.getMonth() !== viewMonth || d.getFullYear() !== viewYear;
                selectedDate = d;
                viewYear = d.getFullYear();
                viewMonth = d.getMonth();
                window.playChime?.("tick");
                render({ dir: moveDir, animateGrid: changedMonth, popSelected: !changedMonth });
            });
            monthGridEl.appendChild(btn);
        }

        if (animateGrid) {
            triggerSlide(monthGridEl, dir);
        }
    }

    function render(opts = {}) {
        const dir = opts.dir || 0;
        const animateGrid = Boolean(opts.animateGrid);
        const popSelected = Boolean(opts.popSelected);

        renderHero(dir);
        if (store.view === "weekly") {
            renderWeeklyArc(dir);
        } else {
            renderMonthlyGrid(dir, animateGrid, popSelected);
        }
        isFirstRender = false;
        if (window.lucide && typeof window.lucide.createIcons === "function") {
            window.lucide.createIcons();
        }
    }

    function selectDate(d, explicitDir, sound = "tick") {
        const dir = explicitDir !== undefined ? explicitDir : compareDates(d, selectedDate);
        if (dir === 0 && isSameDay(d, selectedDate)) return;
        const changedMonth = d.getMonth() !== viewMonth || d.getFullYear() !== viewYear;
        selectedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        viewYear = selectedDate.getFullYear();
        viewMonth = selectedDate.getMonth();
        window.playChime?.(sound);
        render({ dir, animateGrid: changedMonth, popSelected: !changedMonth });
    }

    function shiftMonth(delta) {
        viewMonth += delta;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        window.playChime?.("tick");
        render({ dir: delta > 0 ? 1 : -1, animateGrid: true });
    }

    // Build Aura Swatches inside settings modal
    AURAS.forEach((a) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ac-aura-swatch";
        btn.dataset.aura = a.key;
        btn.innerHTML = `<i style="--sw-grad:${a.grad}"></i><span>${a.label}</span>`;
        btn.addEventListener("click", () => {
            window.playChime?.("tick");
            applyAura(a.key);
        });
        auraGridEl.appendChild(btn);
    });

    function syncWeekStartButtons() {
        weekStartSegEl.querySelectorAll("button").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.week === store.weekStart);
        });
    }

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

    // Events wiring
    segBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            if (btn.dataset.view === store.view) return;
            applyView(btn.dataset.view, true);
        });
    });

    todayBtn.addEventListener("click", () => {
        const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const dir = compareDates(t, selectedDate);
        if (store.view === "monthly" && (viewYear !== t.getFullYear() || viewMonth !== t.getMonth())) {
            const mDir = (t.getFullYear() * 12 + t.getMonth()) > (viewYear * 12 + viewMonth) ? 1 : -1;
            selectedDate = t;
            viewYear = t.getFullYear();
            viewMonth = t.getMonth();
            window.playChime?.("check");
            render({ dir: mDir, animateGrid: true });
            return;
        }
        selectDate(t, dir || 1, "check");
    });

    prevBtn.addEventListener("click", () => shiftMonth(-1));
    nextBtn.addEventListener("click", () => shiftMonth(1));

    weekPrevBtn.addEventListener("click", () => {
        selectDate(addDays(selectedDate, -1), -1);
    });
    weekNextBtn.addEventListener("click", () => {
        selectDate(addDays(selectedDate, 1), 1);
    });

    // Smooth mouse-wheel / trackpad scroll to change dates
    let lastWheelAt = 0;
    function handleWheel(e, isWeekly) {
        const dominant = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(dominant) < 10) return;
        e.preventDefault();
        const now = Date.now();
        if (now - lastWheelAt < 110) return;
        lastWheelAt = now;
        const step = dominant > 0 ? 1 : -1;
        if (isWeekly) {
            selectDate(addDays(selectedDate, step), step);
        } else {
            shiftMonth(step);
        }
    }
    weeklyViewEl.addEventListener("wheel", (e) => handleWheel(e, true), { passive: false });
    monthlyViewEl.addEventListener("wheel", (e) => handleWheel(e, false), { passive: false });

    // Touch / pointer swipe left-right to change dates
    function attachSwipe(el, onStep) {
        let startX = null;
        let startY = null;
        let swiped = false;

        el.addEventListener("pointerdown", (e) => {
            startX = e.clientX;
            startY = e.clientY;
            swiped = false;
        });

        el.addEventListener("pointermove", (e) => {
            if (startX === null || swiped) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                swiped = true;
                onStep(dx < 0 ? 1 : -1);
            }
        });

        const end = () => {
            startX = null;
            startY = null;
            swiped = false;
        };
        el.addEventListener("pointerup", end);
        el.addEventListener("pointercancel", end);
        el.addEventListener("pointerleave", end);
    }

    attachSwipe(weeklyViewEl, (step) => selectDate(addDays(selectedDate, step), step));
    attachSwipe(monthlyViewEl, (step) => shiftMonth(step));

    // Settings Modal handlers
    settingsBtn.addEventListener("click", () => {
        syncWeekStartButtons();
        openModal(settingsModal);
    });
    settingsClose.addEventListener("click", () => closeModal(settingsModal));
    settingsDone.addEventListener("click", () => {
        window.playChime?.("tick");
        closeModal(settingsModal);
    });
    settingsModal.addEventListener("click", (e) => {
        if (e.target === settingsModal) closeModal(settingsModal);
    });
    weekStartSegEl.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => {
            store.weekStart = btn.dataset.week === "mon" ? "mon" : "sun";
            saveStore();
            syncWeekStartButtons();
            window.playChime?.("tick");
            render({ dir: 0, animateGrid: false });
        });
    });
    jumpTodayBtn.addEventListener("click", () => {
        const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const dir = compareDates(t, selectedDate);
        closeModal(settingsModal);
        selectDate(t, dir || 1, "check");
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !settingsModal.hidden) {
            closeModal(settingsModal);
            return;
        }
        if (!settingsModal.hidden) return;
        if (e.key === "ArrowLeft") {
            if (store.view === "weekly") selectDate(addDays(selectedDate, -1), -1);
            else shiftMonth(-1);
        } else if (e.key === "ArrowRight") {
            if (store.view === "weekly") selectDate(addDays(selectedDate, 1), 1);
            else shiftMonth(1);
        }
    });

    // Initialize
    applyAura(store.aura);
    syncWeekStartButtons();
    applyView(store.view, false);
})();
