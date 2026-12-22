(function () {
    const STORAGE_COLOR_KEY = "madwidgets-hijri-color-v1";
    const VALID_COLORS = ["teal", "emerald", "indigo", "sand"];

    const HIJRI_MONTHS = [
        "Muharram",
        "Safar",
        "Rabiul Awal",
        "Rabiul Akhir",
        "Jumadil Awal",
        "Jumadil Akhir",
        "Rajab",
        "Sya'ban",
        "Ramadan",
        "Syawal",
        "Dzulqa'dah",
        "Dzulhijjah"
    ];

    const GREG_MONTHS_SHORT = [
        "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
        "Jul", "Ags", "Sept", "Okt", "Nov", "Des"
    ];

    const GREG_MONTHS_LONG = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];

    const WEEKDAYS_FULL = [
        "Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"
    ];

    /*
     * Tanggal awal bulan Hijriah resmi Indonesia (Kemenag RI / MABIMS).
     * Seluruh rentang 1446 H – 1448 H telah diverifikasi panjang bulan 29/30 hari.
     * Di luar rentang ini menggunakan perhitungan fallback kalender lunar.
     */
    const KEMENAG_MONTH_STARTS = {
        "1446-1": "2024-07-07",
        "1446-2": "2024-08-06",
        "1446-3": "2024-09-05",
        "1446-4": "2024-10-04",
        "1446-5": "2024-11-03",
        "1446-6": "2024-12-03",
        "1446-7": "2025-01-01",
        "1446-8": "2025-01-31",
        "1446-9": "2025-03-01",
        "1446-10": "2025-03-31",
        "1446-11": "2025-04-29",
        "1446-12": "2025-05-28",
        "1447-1": "2025-06-27",
        "1447-2": "2025-07-26",
        "1447-3": "2025-08-25",
        "1447-4": "2025-09-23",
        "1447-5": "2025-10-23",
        "1447-6": "2025-11-22",
        "1447-7": "2025-12-21",
        "1447-8": "2026-01-20",
        "1447-9": "2026-02-19",
        "1447-10": "2026-03-21",
        "1447-11": "2026-04-19",
        "1447-12": "2026-05-18",
        "1448-1": "2026-06-16",
        "1448-2": "2026-07-16",
        "1448-3": "2026-08-14",
        "1448-4": "2026-09-13",
        "1448-5": "2026-10-12",
        "1448-6": "2026-11-11",
        "1448-7": "2026-12-10",
        "1448-8": "2027-01-09",
        "1448-9": "2027-02-08",
        "1448-10": "2027-03-10",
        "1448-11": "2027-04-08",
        "1448-12": "2027-05-08",
        "1449-1": "2027-06-06",
        "1449-2": "2027-07-05",
        "1449-3": "2027-08-04"
    };

    const ISLAMIC_EVENTS = {
        "1-1": "Tahun Baru Islam",
        "1-9": "Puasa Tasu'a",
        "1-10": "Puasa Asyura",
        "3-12": "Maulid Nabi Muhammad SAW",
        "7-27": "Isra Mikraj Nabi Muhammad SAW",
        "8-15": "Nisfu Sya'ban",
        "9-1": "Awal Ramadan",
        "9-17": "Nuzulul Qur'an",
        "9-21": "Malam Ganjil Lailatul Qadar",
        "9-23": "Malam Ganjil Lailatul Qadar",
        "9-25": "Malam Ganjil Lailatul Qadar",
        "9-27": "Malam Ganjil Lailatul Qadar",
        "9-29": "Malam Ganjil Lailatul Qadar",
        "10-1": "Hari Raya Idulfitri (Haram Puasa)",
        "12-9": "Hari Arafah (Puasa Arafah)",
        "12-10": "Hari Raya Iduladha (Haram Puasa)",
        "12-11": "Hari Tasyrik (Haram Puasa)",
        "12-12": "Hari Tasyrik (Haram Puasa)",
        "12-13": "Hari Tasyrik (Haram Puasa)"
    };

    const cardEl = document.getElementById("hc-card");
    const monthNameEl = document.getElementById("hc-month-name");
    const yearLineEl = document.getElementById("hc-year-line");
    const dateRangeEl = document.getElementById("hc-date-range");
    const prevBtn = document.getElementById("hc-prev-btn");
    const nextBtn = document.getElementById("hc-next-btn");
    const todayBtn = document.getElementById("hc-today-btn");
    const gridEl = document.getElementById("hc-grid");
    const gridViewportEl = document.getElementById("hc-grid-viewport");
    const legendEl = document.getElementById("hc-legend");
    const detailDateEl = document.getElementById("hc-detail-date");
    const detailSepEl = document.getElementById("hc-detail-sep");
    const detailTextEl = document.getElementById("hc-detail-text");
    const swatches = document.querySelectorAll(".hc-sw");

    function parseUtcIso(iso) {
        const [y, m, d] = iso.split("-").map(Number);
        return new Date(Date.UTC(y, m - 1, d));
    }

    function addUtcDays(date, days) {
        const d = new Date(date.getTime());
        d.setUTCDate(d.getUTCDate() + days);
        return d;
    }

    function sameLocalDate(utcDate, localDate) {
        return (
            utcDate.getUTCFullYear() === localDate.getFullYear() &&
            utcDate.getUTCMonth() === localDate.getMonth() &&
            utcDate.getUTCDate() === localDate.getDate()
        );
    }

    function shiftHijriMonth(hYear, hMonth, delta) {
        let m = hMonth + delta;
        let y = hYear;
        while (m < 1) { m += 12; y -= 1; }
        while (m > 12) { m -= 12; y += 1; }
        return { hYear: y, hMonth: m };
    }

    // Fallback converter using built-in Islamic Umm al-Qura calendar for far dates
    const umalquraFmt = (() => {
        try {
            return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
                day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC"
            });
        } catch (_) {
            return null;
        }
    })();

    function readFallbackHijri(utcDate) {
        if (!umalquraFmt) return null;
        const parts = umalquraFmt.formatToParts(utcDate);
        const y = Number(parts.find((p) => p.type === "year")?.value);
        const m = Number(parts.find((p) => p.type === "month")?.value);
        const d = Number(parts.find((p) => p.type === "day")?.value);
        if (!y || !m || !d) return null;
        return { hYear: y, hMonth: m, hDay: d };
    }

    function findFallbackMonthStart(targetYear, targetMonth) {
        const anchor = new Date(Date.UTC(2026, 11, 21));
        const anchorH = readFallbackHijri(anchor) || { hYear: 1448, hMonth: 7, hDay: 12 };
        const diffMonths = (targetYear - anchorH.hYear) * 12 + (targetMonth - anchorH.hMonth);
        let probe = addUtcDays(anchor, Math.round(diffMonths * 29.53) - (anchorH.hDay - 1));
        for (let i = 0; i < 45; i++) {
            const h = readFallbackHijri(probe);
            if (!h) break;
            if (h.hYear === targetYear && h.hMonth === targetMonth && h.hDay === 1) {
                return probe;
            }
            const curTotal = h.hYear * 12 + h.hMonth;
            const tgtTotal = targetYear * 12 + targetMonth;
            if (curTotal < tgtTotal) {
                probe = addUtcDays(probe, 1);
            } else if (curTotal > tgtTotal) {
                probe = addUtcDays(probe, -1);
            } else {
                probe = addUtcDays(probe, 1 - h.hDay);
            }
        }
        return probe;
    }

    function getHijriMonthData(hYear, hMonth) {
        const key = `${hYear}-${hMonth}`;
        const next = shiftHijriMonth(hYear, hMonth, 1);
        const nextKey = `${next.hYear}-${next.hMonth}`;

        const startIso = KEMENAG_MONTH_STARTS[key];
        const nextIso = KEMENAG_MONTH_STARTS[nextKey];

        const startDate = startIso ? parseUtcIso(startIso) : findFallbackMonthStart(hYear, hMonth);
        const nextDate = nextIso ? parseUtcIso(nextIso) : findFallbackMonthStart(next.hYear, next.hMonth);

        let length = Math.round((nextDate.getTime() - startDate.getTime()) / 86400000);
        if (length !== 29 && length !== 30) length = 30;

        return { hYear, hMonth, startDate, length, isOfficial: Boolean(startIso) };
    }

    function getTodayHijri() {
        const now = new Date();
        const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
        const entries = Object.entries(KEMENAG_MONTH_STARTS)
            .map(([k, iso]) => {
                const [y, m] = k.split("-").map(Number);
                return { hYear: y, hMonth: m, startMs: parseUtcIso(iso).getTime() };
            })
            .sort((a, b) => a.startMs - b.startMs);

        const tMs = todayUtc.getTime();
        for (let i = 0; i < entries.length - 1; i++) {
            if (tMs >= entries[i].startMs && tMs < entries[i + 1].startMs) {
                return {
                    hYear: entries[i].hYear,
                    hMonth: entries[i].hMonth,
                    hDay: Math.round((tMs - entries[i].startMs) / 86400000) + 1
                };
            }
        }
        const fb = readFallbackHijri(todayUtc);
        return fb || { hYear: 1448, hMonth: 7, hDay: 12 };
    }

    function isForbiddenFasting(hMonth, hDay) {
        if (hMonth === 10 && hDay === 1) return true;
        if (hMonth === 12 && hDay >= 10 && hDay <= 13) return true;
        return false;
    }

    function isAyyamulBidh(hMonth, hDay) {
        if (hMonth === 9) return false;
        if (hMonth === 12 && hDay === 13) return false;
        return hDay >= 13 && hDay <= 15;
    }

    function isSpecialSunnah(hMonth, hDay) {
        if (hMonth === 1 && (hDay === 9 || hDay === 10)) return true;
        if (hMonth === 12 && hDay >= 1 && hDay <= 9) return true;
        return false;
    }

    function isSeninKamis(hMonth, hDay, weekday) {
        if (hMonth === 9) return false;
        if (isForbiddenFasting(hMonth, hDay)) return false;
        return weekday === 1 || weekday === 4;
    }

    function getHighlightType(hMonth, hDay, weekday) {
        if (isForbiddenFasting(hMonth, hDay)) return "fb";
        if (isSpecialSunnah(hMonth, hDay)) return "sp";
        if (isAyyamulBidh(hMonth, hDay)) return "ab";
        if (isSeninKamis(hMonth, hDay, weekday)) return "sk";
        return "";
    }

    function getDayNotes(hMonth, hDay, weekday) {
        const notes = [];
        const evKey = `${hMonth}-${hDay}`;
        if (ISLAMIC_EVENTS[evKey]) {
            notes.push(ISLAMIC_EVENTS[evKey]);
        }
        if (hMonth === 9) {
            notes.push("Puasa Ramadan");
        } else if (!isForbiddenFasting(hMonth, hDay)) {
            if (isAyyamulBidh(hMonth, hDay)) notes.push("Puasa Ayyamul Bidh");
            if (hMonth === 12 && hDay >= 1 && hDay <= 8) notes.push("Puasa Sunnah Dzulhijjah");
            if (isSeninKamis(hMonth, hDay, weekday)) {
                notes.push(weekday === 1 ? "Puasa Senin" : "Puasa Kamis");
            }
            if (hMonth === 10 && hDay >= 2 && hDay <= 7) {
                notes.push("Anjuran Puasa Syawal");
            }
        }
        return notes;
    }

    function loadColor() {
        const p = (new URLSearchParams(window.location.search).get("color") || "").toLowerCase();
        if (VALID_COLORS.includes(p)) return p;
        try {
            const saved = localStorage.getItem(STORAGE_COLOR_KEY);
            if (VALID_COLORS.includes(saved)) return saved;
        } catch (_) {}
        return "teal";
    }

    function applyColor(color, save = true) {
        if (!VALID_COLORS.includes(color)) return;
        cardEl.setAttribute("data-color", color);
        swatches.forEach((sw) => sw.classList.toggle("active", sw.dataset.color === color));
        if (save) {
            try { localStorage.setItem(STORAGE_COLOR_KEY, color); } catch (_) {}
        }
    }

    const params = new URLSearchParams(window.location.search);
    if ((params.get("legend") || "").toLowerCase() === "hide") {
        document.body.setAttribute("data-legend", "hide");
    }

    const todayLocal = new Date();
    const todayHijri = getTodayHijri();
    let viewYear = todayHijri.hYear;
    let viewMonth = todayHijri.hMonth;
    let selectedDay = todayHijri.hDay;

    function updateDetail(dayObj) {
        if (!dayObj) {
            detailDateEl.textContent = "";
            detailSepEl.hidden = true;
            detailTextEl.textContent = "";
            return;
        }
        const g = dayObj.greg;
        const wd = WEEKDAYS_FULL[dayObj.weekday];
        const gLabel = `${wd}, ${g.getUTCDate()} ${GREG_MONTHS_LONG[g.getUTCMonth()]} ${g.getUTCFullYear()}`;
        detailDateEl.textContent = `${dayObj.hDay} ${HIJRI_MONTHS[viewMonth - 1]} · ${gLabel}`;
        const notes = getDayNotes(viewMonth, dayObj.hDay, dayObj.weekday);
        if (notes.length > 0) {
            detailSepEl.hidden = false;
            detailTextEl.textContent = notes.join(" · ");
        } else {
            detailSepEl.hidden = false;
            detailTextEl.textContent = dayObj.isOfficial ? "Resmi Kemenag RI" : "Kalender Hijriyah";
        }
    }

    function render(direction = 0) {
        const data = getHijriMonthData(viewYear, viewMonth);
        const endDate = addUtcDays(data.startDate, data.length - 1);
        const startYear = data.startDate.getUTCFullYear();
        const endYear = endDate.getUTCFullYear();

        const monthTitle = HIJRI_MONTHS[viewMonth - 1];
        monthNameEl.textContent = monthTitle;
        monthNameEl.classList.toggle("is-long", monthTitle.length >= 11);
        yearLineEl.textContent = startYear === endYear
            ? `${viewYear} H / ${startYear}`
            : `${viewYear} H / ${startYear}–${endYear}`;
        dateRangeEl.textContent = `${data.startDate.getUTCDate()} ${GREG_MONTHS_SHORT[data.startDate.getUTCMonth()]} – ${endDate.getUTCDate()} ${GREG_MONTHS_SHORT[endDate.getUTCMonth()]}`;

        const leadBlanks = data.startDate.getUTCDay();
        const days = [];
        for (let i = 1; i <= data.length; i++) {
            const greg = addUtcDays(data.startDate, i - 1);
            const weekday = greg.getUTCDay();
            const type = getHighlightType(viewMonth, i, weekday);
            const hasEvent = Boolean(ISLAMIC_EVENTS[`${viewMonth}-${i}`]);
            const isMajorEvent = hasEvent && !["Puasa Tasu'a", "Puasa Asyura", "Hari Arafah (Puasa Arafah)"].includes(ISLAMIC_EVENTS[`${viewMonth}-${i}`]);
            days.push({
                hDay: i,
                greg,
                weekday,
                type,
                hasEvent,
                isMajorEvent,
                isToday: sameLocalDate(greg, todayLocal),
                isOfficial: data.isOfficial
            });
        }

        const byDay = new Map(days.map((d) => [d.hDay, d]));
        let hasSk = false;
        let hasAb = false;
        let hasSp = false;
        let hasFb = false;
        let hasEv = false;

        days.forEach((d) => {
            if (d.type === "sk") hasSk = true;
            if (d.type === "ab") hasAb = true;
            if (d.type === "sp") hasSp = true;
            if (d.type === "fb") hasFb = true;
            if (d.isMajorEvent) hasEv = true;
        });

        gridEl.classList.toggle("is-ramadan", viewMonth === 9);
        gridEl.innerHTML = "";

        for (let b = 0; b < leadBlanks; b++) {
            const empty = document.createElement("div");
            empty.className = "hc-cell is-empty";
            empty.setAttribute("aria-hidden", "true");
            gridEl.appendChild(empty);
        }

        days.forEach((d) => {
            const btn = document.createElement("button");
            btn.type = "button";
            const classes = ["hc-cell"];
            if (d.isToday) classes.push("is-today");
            if (d.hDay === selectedDay) classes.push("is-selected");

            if (d.type === "sk") {
                const prevSame = byDay.get(d.hDay - 7)?.type === "sk";
                const nextSame = byDay.get(d.hDay + 7)?.type === "sk";
                if (prevSame && nextSame) classes.push("sk-mid");
                else if (prevSame) classes.push("sk-bot");
                else if (nextSame) classes.push("sk-top");
                else classes.push("sk-solo");
            } else if (d.type === "ab" || d.type === "sp") {
                const pfx = d.type;
                const prev = byDay.get(d.hDay - 1);
                const next = byDay.get(d.hDay + 1);
                const linkPrev = prev && prev.type === pfx && prev.weekday !== 6;
                const linkNext = next && next.type === pfx && next.weekday !== 0;
                if (linkPrev && linkNext) classes.push(`${pfx}-mid`);
                else if (linkPrev) classes.push(`${pfx}-right`);
                else if (linkNext) classes.push(`${pfx}-left`);
                else classes.push(`${pfx}-solo`);
            } else if (d.type === "fb") {
                classes.push("is-forbidden");
            }

            btn.className = classes.join(" ");
            btn.setAttribute("data-day", String(d.hDay));
            const dayNotes = getDayNotes(viewMonth, d.hDay, d.weekday);
            const gShort = `${d.greg.getUTCDate()} ${GREG_MONTHS_SHORT[d.greg.getUTCMonth()]}`;
            btn.setAttribute("aria-label", `${d.hDay} ${HIJRI_MONTHS[viewMonth - 1]} (${gShort})${dayNotes.length ? " — " + dayNotes.join(", ") : ""}`);
            if (dayNotes.length) btn.title = dayNotes.join(" · ");

            const dotHtml = d.isMajorEvent ? `<i class="hc-ev-dot" aria-hidden="true"></i>` : "";
            btn.innerHTML = `<span class="hc-cell-inner"><span class="hc-hijri">${d.hDay}${dotHtml}</span><span class="hc-greg">${gShort}</span></span>`;

            btn.addEventListener("click", () => {
                selectedDay = d.hDay;
                gridEl.querySelectorAll(".hc-cell.is-selected").forEach((el) => el.classList.remove("is-selected"));
                btn.classList.add("is-selected");
                updateDetail(d);
                window.playChime?.("tick");
            });

            gridEl.appendChild(btn);
        });

        // Build context-aware compact legend
        const legParts = [];
        if (viewMonth === 9) {
            legParts.push(`<span class="hc-leg-item"><i class="hc-leg-swatch" style="background:var(--hc-header)"></i>Bulan Ramadan</span>`);
        }
        if (hasSk) {
            legParts.push(`<span class="hc-leg-item"><i class="hc-leg-swatch is-sk"></i>Puasa Senin-Kamis</span>`);
        }
        if (hasAb) {
            const abRange = viewMonth === 12 ? "14–15" : "13–15";
            legParts.push(`<span class="hc-leg-item"><i class="hc-leg-swatch is-ab"></i><strong>${abRange}</strong> Ayyamul Bidh</span>`);
        }
        if (hasSp) {
            const spLabel = viewMonth === 1 ? "Tasu'a & Asyura" : "Dzulhijjah & Arafah";
            legParts.push(`<span class="hc-leg-item"><i class="hc-leg-swatch is-sp"></i>${spLabel}</span>`);
        }
        if (hasEv) {
            legParts.push(`<span class="hc-leg-item"><i class="hc-leg-swatch is-ev"></i>Event Muslim</span>`);
        }
        if (hasFb) {
            legParts.push(`<span class="hc-leg-item"><i class="hc-leg-swatch is-fb"></i>Haram Puasa</span>`);
        }
        legendEl.innerHTML = legParts.join("");

        // Show detail for selected day (or today if in view, otherwise day 1)
        const targetDayObj = byDay.get(selectedDay) || days.find((d) => d.isToday) || days[0];
        if (targetDayObj) {
            selectedDay = targetDayObj.hDay;
            updateDetail(targetDayObj);
        }

        if (direction !== 0) {
            gridEl.classList.remove("anim-next", "anim-prev");
            void gridEl.offsetWidth;
            gridEl.classList.add(direction > 0 ? "anim-next" : "anim-prev");
        }
    }

    function changeMonth(delta) {
        const next = shiftHijriMonth(viewYear, viewMonth, delta);
        viewYear = next.hYear;
        viewMonth = next.hMonth;
        selectedDay = (viewYear === todayHijri.hYear && viewMonth === todayHijri.hMonth)
            ? todayHijri.hDay
            : 1;
        window.playChime?.("tick");
        render(delta);
    }

    prevBtn.addEventListener("click", () => changeMonth(-1));
    nextBtn.addEventListener("click", () => changeMonth(1));

    todayBtn.addEventListener("click", () => {
        const changed = viewYear !== todayHijri.hYear || viewMonth !== todayHijri.hMonth;
        viewYear = todayHijri.hYear;
        viewMonth = todayHijri.hMonth;
        selectedDay = todayHijri.hDay;
        window.playChime?.("success");
        render(changed ? 1 : 0);
    });

    swatches.forEach((sw) => {
        sw.addEventListener("click", () => {
            const color = sw.dataset.color;
            if (cardEl.getAttribute("data-color") === color) return;
            applyColor(color, true);
            window.playChime?.("toggle");
        });
    });

    // Swipe & gentle wheel navigation
    let touchStartX = null;
    gridViewportEl.addEventListener("touchstart", (e) => {
        touchStartX = e.touches[0]?.clientX ?? null;
    }, { passive: true });
    gridViewportEl.addEventListener("touchend", (e) => {
        if (touchStartX === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
        touchStartX = null;
        if (Math.abs(dx) > 48) {
            changeMonth(dx < 0 ? 1 : -1);
        }
    }, { passive: true });

    let wheelLock = false;
    gridViewportEl.addEventListener("wheel", (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 28 && !wheelLock) {
            e.preventDefault();
            wheelLock = true;
            changeMonth(e.deltaX > 0 ? 1 : -1);
            setTimeout(() => { wheelLock = false; }, 280);
        }
    }, { passive: false });

    document.addEventListener("keydown", (e) => {
        if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
        if (e.key === "ArrowLeft") changeMonth(-1);
        if (e.key === "ArrowRight") changeMonth(1);
    });

    applyColor(loadColor(), false);
    render(0);

    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }
})();
