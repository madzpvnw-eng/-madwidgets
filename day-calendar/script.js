const STORAGE_NOTE_KEY = "madwidgets-daycal-note";

const monthEl = document.getElementById("daycal-month");
const dayEl = document.getElementById("daycal-day");
const captionEl = document.getElementById("daycal-caption");
const footerBtn = document.getElementById("daycal-footer");
const prevBtn = document.getElementById("prev-day");
const nextBtn = document.getElementById("next-day");
const todayResetBtn = document.getElementById("today-reset");

const params = new URLSearchParams(window.location.search);
const paramDate = (params.get("date") || "").trim();
const paramNote = (params.get("note") || "").trim();

const SPECIAL_DATES = {
    "01-01": "New year, clean page.",
    "02-14": "A little kindness goes far.",
    "02-29": "Hey, it's not a joke, it's just a leap year :)",
    "04-01": "Stay curious today.",
    "10-31": "Cozy autumn evening.",
    "12-25": "Warm wishes and calm moments.",
    "12-31": "One last page of the year."
};

const WEEKDAY_NOTES = [
    "Sunday · Slow down and recharge.",
    "Monday · Fresh week, clear focus.",
    "Tuesday · Steady progress wins.",
    "Wednesday · Halfway through the week.",
    "Thursday · Keep the momentum going.",
    "Friday · Finish strong today.",
    "Saturday · Make room for joy."
];

let customNote = paramNote || "";
if (!paramNote) {
    try {
        customNote = localStorage.getItem(STORAGE_NOTE_KEY) || "";
    } catch (_) {}
}

function parseLocalDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    const [y, m, d] = str.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    if (isNaN(dt.getTime())) return null;
    return dt;
}

function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

let activeDate = parseLocalDate(paramDate) || new Date();
let lastDateKey = "";

function getCaptionForDate(dateObj) {
    if (customNote) return customNote;
    const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
    const dd = String(dateObj.getDate()).padStart(2, "0");
    const special = SPECIAL_DATES[`${mm}-${dd}`];
    if (special) return special;
    return WEEKDAY_NOTES[dateObj.getDay()];
}

function render(animate = false) {
    const today = new Date();
    const monthName = activeDate.toLocaleDateString("en-US", { month: "long" });
    const dayNum = String(activeDate.getDate());
    const caption = getCaptionForDate(activeDate);
    const isToday = sameDay(activeDate, today);

    const dateKey = `${activeDate.getFullYear()}-${activeDate.getMonth()}-${activeDate.getDate()}`;
    todayResetBtn.hidden = isToday;

    const applyText = () => {
        monthEl.textContent = monthName;
        dayEl.textContent = dayNum;
        captionEl.textContent = caption;
        lastDateKey = dateKey;
    };

    if (animate && dateKey !== lastDateKey) {
        dayEl.classList.add("switching");
        setTimeout(() => {
            applyText();
            dayEl.classList.remove("switching");
        }, 120);
    } else {
        applyText();
    }
}

prevBtn.addEventListener("click", () => {
    activeDate = new Date(activeDate.getFullYear(), activeDate.getMonth(), activeDate.getDate() - 1);
    window.playChime?.("tick");
    render(true);
});

nextBtn.addEventListener("click", () => {
    activeDate = new Date(activeDate.getFullYear(), activeDate.getMonth(), activeDate.getDate() + 1);
    window.playChime?.("tick");
    render(true);
});

todayResetBtn.addEventListener("click", () => {
    activeDate = new Date();
    window.playChime?.("pop");
    render(true);
});

footerBtn.addEventListener("click", async () => {
    if (!window.showInputModal) return;
    const result = await window.showInputModal({
        title: "Daily caption",
        message: "Leave blank to show the automatic daily line.",
        fields: [
            {
                name: "note",
                label: "Bottom caption",
                value: customNote,
                placeholder: "e.g. Hey, it's not a joke, it's just a leap year :)"
            }
        ],
        chips: ["Focus mode", "Make it count", "Rest & reset"],
        submitText: "Save Caption"
    });
    if (result === null) return;
    customNote = (result.note || "").trim();
    try {
        if (customNote) localStorage.setItem(STORAGE_NOTE_KEY, customNote);
        else localStorage.removeItem(STORAGE_NOTE_KEY);
    } catch (_) {}
    render(false);
    window.showToast?.(customNote ? "Caption updated!" : "Using automatic daily caption", "check");
});

// Auto-rollover at midnight if viewing today
setInterval(() => {
    if (!paramDate && sameDay(activeDate, new Date())) {
        render(false);
    } else if (!paramDate && todayResetBtn.hidden) {
        activeDate = new Date();
        render(true);
    }
}, 60000);

render(false);
