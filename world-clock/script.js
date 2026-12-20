const STORAGE_KEY = "madwidgets-worldclock-zones";
const el = document.getElementById("clocks");
const addCityBtn = document.getElementById("add-city-btn");

const COMMON_ZONES = {
    "jakarta": "Asia/Jakarta",
    "bandung": "Asia/Jakarta",
    "surabaya": "Asia/Jakarta",
    "bali": "Asia/Makassar",
    "tokyo": "Asia/Tokyo",
    "osaka": "Asia/Tokyo",
    "seoul": "Asia/Seoul",
    "singapore": "Asia/Singapore",
    "kuala lumpur": "Asia/Kuala_Lumpur",
    "bangkok": "Asia/Bangkok",
    "hong kong": "Asia/Hong_Kong",
    "taipei": "Asia/Taipei",
    "dubai": "Asia/Dubai",
    "london": "Europe/London",
    "paris": "Europe/Paris",
    "berlin": "Europe/Berlin",
    "amsterdam": "Europe/Amsterdam",
    "madrid": "Europe/Madrid",
    "new york": "America/New_York",
    "toronto": "America/Toronto",
    "chicago": "America/Chicago",
    "los angeles": "America/Los_Angeles",
    "san francisco": "America/Los_Angeles",
    "sydney": "Australia/Sydney",
    "melbourne": "Australia/Melbourne",
    "auckland": "Pacific/Auckland"
};

let zones = [
    ["Jakarta", "Asia/Jakarta"],
    ["Tokyo", "Asia/Tokyo"],
    ["London", "Europe/London"],
    ["New York", "America/New_York"]
];

try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) zones = JSON.parse(saved);
} catch (_) {}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(zones));
    } catch (_) {}
}

function getLocalHour() {
    return new Date().getHours();
}

function render() {
    const now = new Date();
    el.innerHTML = zones.map(([city, tz], idx) => {
        try {
            const timeStr = new Intl.DateTimeFormat("en-GB", {
                timeZone: tz,
                hour: "2-digit",
                minute: "2-digit",
                hour12: false
            }).format(now);

            const dayName = new Intl.DateTimeFormat("en-US", {
                timeZone: tz,
                weekday: "short"
            }).format(now);

            const hourInTz = parseInt(new Intl.DateTimeFormat("en-US", {
                timeZone: tz,
                hour: "numeric",
                hour12: false
            }).format(now), 10);

            const isDay = hourInTz >= 6 && hourInTz < 18;
            const icon = isDay ? "☀️" : "🌙";

            const localHours = getLocalHour();
            const diff = hourInTz - localHours;
            const diffStr = diff === 0 ? "Same time" : (diff > 0 ? `+${diff} hrs` : `${diff} hrs`);

            return `
                <div class="clock-row">
                    <div class="clock-left">
                        <span class="daynight-icon">${icon}</span>
                        <div class="city-info">
                            <strong>${city}</strong>
                            <small>${dayName} · ${diffStr}</small>
                        </div>
                    </div>
                    <div class="clock-right">
                        <span class="time-str">${timeStr}</span>
                        <button type="button" class="row-remove-btn" data-index="${idx}" title="Remove ${city}" aria-label="Remove ${city}">
                            <i data-lucide="x"></i>
                        </button>
                    </div>
                </div>
            `;
        } catch (_) {
            return "";
        }
    }).join("");

    el.querySelectorAll(".row-remove-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const idx = parseInt(btn.dataset.index, 10);
            if (!isNaN(idx) && zones.length > 1) {
                zones.splice(idx, 1);
                save();
                window.playChime?.("tick");
                render();
            } else {
                window.showToast?.("Keep at least one city", "info");
            }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}

addCityBtn.addEventListener("click", async () => {
    const result = await window.showInputModal({
        title: "Add world city",
        message: "Pick a popular city or type your own.",
        fields: [{ name: "city", label: "City name", value: "", placeholder: "e.g. Paris, Sydney, Singapore" }],
        chips: ["Singapore", "Paris", "Dubai", "Sydney", "Seoul", "San Francisco"],
        submitText: "Add City",
        validate: (vals) => !vals.city.trim() ? "Please enter a city name." : null
    });
    if (!result) return;

    const rawCity = result.city.trim();
    const tz = COMMON_ZONES[rawCity.toLowerCase()];
    if (!tz) {
        window.showToast?.(`Added ${rawCity} (UTC fallback)`, "info");
    }
    zones.push([rawCity, tz || "UTC"]);
    save();
    window.playChime?.("pop");
    render();
});

render();
setInterval(() => {
    const now = new Date();
    const rows = el.querySelectorAll(".clock-row");
    if (rows.length !== zones.length) {
        render();
        return;
    }
    rows.forEach((row, idx) => {
        const tz = zones[idx][1];
        const timeEl = row.querySelector(".time-str");
        if (timeEl) {
            try {
                timeEl.textContent = new Intl.DateTimeFormat("en-GB", {
                    timeZone: tz,
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false
                }).format(now);
            } catch (_) {}
        }
    });
}, 1000);