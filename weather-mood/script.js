(function () {
    const STORAGE_CITY_KEY = "madwidgets-wm-city";
    const STORAGE_UNIT_KEY = "madwidgets-wm-unit";

    const cardEl = document.getElementById("wm-card");
    const fxEl = document.getElementById("wm-fx");
    const moodBtn = document.getElementById("wm-mood-btn");
    const moodLabelEl = document.getElementById("wm-mood-label");
    const unitBtn = document.getElementById("wm-unit-btn");
    const tempEl = document.getElementById("wm-temp");
    const condEl = document.getElementById("wm-cond");
    const feelsEl = document.getElementById("wm-feels");
    const cityBtn = document.getElementById("wm-city-btn");
    const cityEl = document.getElementById("wm-city");
    const aqiEl = document.getElementById("wm-aqi");
    const aqiTextEl = document.getElementById("wm-aqi-text");
    const forecastEl = document.getElementById("wm-forecast");
    const advIconEl = document.getElementById("wm-adv-icon");
    const advTextEl = document.getElementById("wm-adv-text");
    const humEl = document.getElementById("wm-hum");

    const params = new URLSearchParams(window.location.search);
    const paramUnit = (params.get("unit") || "").toLowerCase();
    const paramMood = (params.get("mood") || "auto").toLowerCase();

    const MOOD_CYCLE = ["auto", "sun", "rain", "wind", "cloud", "snow", "fog", "storm", "night"];
    const MOOD_NAMES = {
        auto: "Live",
        sun: "Sunny",
        rain: "Rain",
        wind: "Windy",
        cloud: "Cloudy",
        snow: "Snow",
        fog: "Fog",
        storm: "Storm",
        night: "Night"
    };

    let unit = (paramUnit === "f" || paramUnit === "c")
        ? paramUnit
        : (localStorage.getItem(STORAGE_UNIT_KEY) === "f" ? "f" : "c");

    let currentCity = (params.get("city") || "").trim()
        || localStorage.getItem(STORAGE_CITY_KEY)
        || "Jakarta";

    let moodOverride = MOOD_CYCLE.includes(paramMood) ? paramMood : "auto";
    let weatherState = null;

    const CODE_MAP = {
        0:  { text: "Clear",        icon: "sun",            mood: "sun" },
        1:  { text: "Mostly Clear", icon: "sun-medium",     mood: "sun" },
        2:  { text: "Partly Cloudy", icon: "cloud-sun",     mood: "cloud" },
        3:  { text: "Cloudy",       icon: "cloud",          mood: "cloud" },
        45: { text: "Foggy",        icon: "cloud-fog",      mood: "fog" },
        48: { text: "Rime Fog",     icon: "cloud-fog",      mood: "fog" },
        51: { text: "Drizzle",      icon: "cloud-drizzle",  mood: "rain" },
        53: { text: "Drizzle",      icon: "cloud-drizzle",  mood: "rain" },
        55: { text: "Heavy Drizzle", icon: "cloud-rain",    mood: "rain" },
        61: { text: "Light Rain",   icon: "cloud-rain",     mood: "rain" },
        63: { text: "Rain",         icon: "cloud-rain",     mood: "rain" },
        65: { text: "Heavy Rain",   icon: "cloud-rain",     mood: "rain" },
        71: { text: "Light Snow",   icon: "snowflake",      mood: "snow" },
        73: { text: "Snow",         icon: "snowflake",      mood: "snow" },
        75: { text: "Heavy Snow",   icon: "snowflake",      mood: "snow" },
        80: { text: "Showers",      icon: "cloud-rain",     mood: "rain" },
        81: { text: "Showers",      icon: "cloud-rain",     mood: "rain" },
        82: { text: "Heavy Showers", icon: "cloud-rain",    mood: "rain" },
        85: { text: "Snow Showers", icon: "snowflake",      mood: "snow" },
        86: { text: "Snow Showers", icon: "snowflake",      mood: "snow" },
        95: { text: "Thunderstorm", icon: "cloud-lightning", mood: "storm" },
        96: { text: "Storm & Hail", icon: "cloud-lightning", mood: "storm" },
        99: { text: "Severe Storm", icon: "cloud-lightning", mood: "storm" }
    };

    function getCodeMeta(code, isDay = 1, windKmh = 0) {
        const base = CODE_MAP[code] || { text: "Cloudy", icon: "cloud", mood: "cloud" };
        if (windKmh >= 28 && base.mood !== "rain" && base.mood !== "storm" && base.mood !== "snow") {
            return { text: "Windy", icon: "wind", mood: "wind" };
        }
        if (isDay === 0 && (base.mood === "sun")) {
            return { text: "Clear Night", icon: "moon", mood: "night" };
        }
        return base;
    }

    function renderSkyFx(mood) {
        cardEl.setAttribute("data-mood", mood);
        switch (mood) {
            case "sun":
                fxEl.innerHTML = `<div class="fx-sun-orb"></div>`;
                break;
            case "night":
                fxEl.innerHTML = `
                    <div class="fx-moon"></div>
                    <span class="fx-star" style="top:22px;left:58%;animation-delay:0.2s"></span>
                    <span class="fx-star" style="top:54px;left:78%;animation-delay:1.1s;width:2px;height:2px"></span>
                    <span class="fx-star" style="top:38px;left:42%;animation-delay:1.9s;width:2.5px;height:2.5px"></span>
                    <span class="fx-star" style="top:72px;left:64%;animation-delay:0.6s;width:2px;height:2px"></span>
                `;
                break;
            case "cloud":
                fxEl.innerHTML = `
                    <div class="fx-cloud-arc" style="top:-22px;right:-18px;width:130px;height:86px;animation-delay:0s"></div>
                    <div class="fx-cloud-arc" style="top:14px;right:24px;width:96px;height:56px;animation-delay:1.8s"></div>
                `;
                break;
            case "rain": {
                let drops = "";
                for (let i = 0; i < 12; i++) {
                    const left = 18 + (i * 7.2);
                    const delay = (i * 0.19) % 1.4;
                    drops += `<span class="fx-rain-drop" style="left:${left}%;top:${(i % 3) * -12}px;animation-delay:${delay.toFixed(2)}s"></span>`;
                }
                fxEl.innerHTML = drops;
                break;
            }
            case "snow": {
                let flakes = "";
                for (let i = 0; i < 11; i++) {
                    const size = 2.5 + (i % 3) * 1.4;
                    const left = 14 + i * 7.8;
                    const delay = (i * 0.42) % 4;
                    flakes += `<span class="fx-snow-dot" style="width:${size}px;height:${size}px;left:${left}%;top:-10px;animation-delay:${delay.toFixed(2)}s"></span>`;
                }
                fxEl.innerHTML = flakes;
                break;
            }
            case "fog":
                fxEl.innerHTML = `
                    <div class="fx-fog-band" style="top:20px;animation-delay:0s"></div>
                    <div class="fx-fog-band" style="top:54px;animation-delay:2.4s;opacity:0.7"></div>
                `;
                break;
            case "wind":
                fxEl.innerHTML = `
                    <svg class="fx-turbine" viewBox="0 0 96 92" xmlns="http://www.w3.org/2000/svg">
                        <path class="fx-breeze-line" d="M 8 56 Q 36 44, 62 52 T 92 44"/>
                        <path class="fx-breeze-line" style="animation-delay:0.8s;opacity:0.55" d="M 16 68 Q 44 58, 70 64"/>
                        <line x1="48" y1="40" x2="48" y2="86" stroke="rgba(255,255,255,0.68)" stroke-width="2" stroke-linecap="round"/>
                        <g class="fx-blades">
                            <path d="M48 40 L45.5 14 L50.5 14 Z" fill="rgba(255,255,255,0.88)"/>
                            <path d="M48 40 L69.5 55 L67 59.2 Z" fill="rgba(255,255,255,0.82)"/>
                            <path d="M48 40 L26.5 55 L29 59.2 Z" fill="rgba(255,255,255,0.82)"/>
                        </g>
                        <circle cx="48" cy="40" r="3" fill="#FFFFFF"/>
                    </svg>
                `;
                break;
            case "storm":
                fxEl.innerHTML = `
                    <div class="fx-flash"></div>
                    <span class="fx-rain-drop" style="left:36%;top:0;animation-delay:0.1s"></span>
                    <span class="fx-rain-drop" style="left:54%;top:-8px;animation-delay:0.5s"></span>
                    <span class="fx-rain-drop" style="left:72%;top:2px;animation-delay:0.9s"></span>
                    <span class="fx-rain-drop" style="left:86%;top:-6px;animation-delay:1.2s"></span>
                `;
                break;
            default:
                fxEl.innerHTML = "";
        }
    }

    function fmtTemp(c) {
        return Math.round(unit === "f" ? (c * 9) / 5 + 32 : c);
    }

    function getAqiInfo(aqiVal) {
        if (aqiVal === null || aqiVal === undefined || isNaN(aqiVal)) {
            return { level: "good", label: "AQI --", word: "Air data pending" };
        }
        const n = Math.round(aqiVal);
        if (n <= 40) return { level: "good", label: `AQI ${n} · Good`, word: "Fresh air quality" };
        if (n <= 80) return { level: "moderate", label: `AQI ${n} · Fair`, word: "Moderate air quality" };
        return { level: "poor", label: `AQI ${n} · Poor`, word: "Limit outdoor exertion" };
    }

    function getAdvisory(mood, aqiLevel, windKmh) {
        if (mood === "storm") return { icon: "cloud-lightning", text: "Stay indoors · Storm alert" };
        if (mood === "rain") return { icon: "umbrella", text: "Carry an umbrella today" };
        if (mood === "snow") return { icon: "snowflake", text: "Layer up · Cold & snowy" };
        if (mood === "fog") return { icon: "eye", text: "Low visibility · Drive safe" };
        if (mood === "wind" || windKmh >= 28) return { icon: "wind", text: `Breezy · ${Math.round(windKmh)} km/h gusts` };
        if (aqiLevel === "poor") return { icon: "alert-triangle", text: "Consider a mask outdoors" };
        if (mood === "night") return { icon: "moon", text: "Calm evening conditions" };
        if (mood === "sun") return { icon: "sun", text: "Bright skies · Stay hydrated" };
        return { icon: "shield-check", text: "Comfortable conditions" };
    }

    function findNextHourIndex(hourlyTimes, currentIso) {
        if (!hourlyTimes || hourlyTimes.length === 0) return 0;
        const targetPrefix = (currentIso || "").slice(0, 13);
        const idx = hourlyTimes.findIndex((t) => t.slice(0, 13) >= targetPrefix);
        return idx >= 0 ? idx : 0;
    }

    function render() {
        if (!weatherState) return;
        const { city, cur, hourly, daily, aqi } = weatherState;

        const liveMeta = getCodeMeta(cur.weather_code, cur.is_day, cur.wind_speed_10m);
        const activeMood = moodOverride === "auto" ? liveMeta.mood : moodOverride;

        renderSkyFx(activeMood);
        moodLabelEl.textContent = MOOD_NAMES[moodOverride] || "Live";

        tempEl.textContent = fmtTemp(cur.temperature_2m);
        condEl.textContent = liveMeta.text;
        feelsEl.textContent = `Feels ${fmtTemp(cur.apparent_temperature ?? cur.temperature_2m)}°`;
        cityEl.textContent = city;
        humEl.textContent = `${Math.round(cur.relative_humidity_2m)}% RH`;

        const aqiInfo = getAqiInfo(aqi);
        aqiEl.setAttribute("data-level", aqiInfo.level);
        aqiTextEl.textContent = aqiInfo.label;

        const adv = getAdvisory(activeMood, aqiInfo.level, cur.wind_speed_10m);
        advTextEl.textContent = adv.text;
        if (advIconEl) advIconEl.setAttribute("data-lucide", adv.icon);

        // 3-slot forecast: +1h, +3h, Tomorrow
        const baseIdx = findNextHourIndex(hourly.time, cur.time);
        const idx1 = Math.min(hourly.time.length - 1, baseIdx + 1);
        const idx3 = Math.min(hourly.time.length - 1, baseIdx + 3);

        const slot1Meta = getCodeMeta(hourly.weather_code[idx1], 1);
        const slot3Meta = getCodeMeta(hourly.weather_code[idx3], 1);
        const tmrwMeta = getCodeMeta(daily.weather_code[1] ?? cur.weather_code, 1);

        const slots = [
            { icon: slot1Meta.icon, temp: `${fmtTemp(hourly.temperature_2m[idx1])}°`, label: "+1h" },
            { icon: slot3Meta.icon, temp: `${fmtTemp(hourly.temperature_2m[idx3])}°`, label: "+3h" },
            { icon: tmrwMeta.icon,  temp: `${fmtTemp(daily.temperature_2m_max[1] ?? cur.temperature_2m)}°`, label: "Tmrw" }
        ];

        forecastEl.innerHTML = slots.map((s) => `
            <div class="wm-slot">
                <span class="wm-slot-icon"><i data-lucide="${s.icon}"></i></span>
                <strong class="wm-slot-temp" data-tabular>${s.temp}</strong>
                <span class="wm-slot-lbl">${s.label}</span>
            </div>
        `).join("");

        if (window.lucide) window.lucide.createIcons();
    }

    async function fetchWeather(cityQuery, notify = false) {
        try {
            condEl.textContent = "Loading...";
            const geoRes = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en`
            );
            const geoData = await geoRes.json();
            if (!geoData.results || geoData.results.length === 0) {
                throw new Error("City not found");
            }

            const place = geoData.results[0];
            const weatherUrl =
                `https://api.open-meteo.com/v1/forecast`
                + `?latitude=${place.latitude}&longitude=${place.longitude}`
                + `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day`
                + `&hourly=temperature_2m,weather_code`
                + `&daily=weather_code,temperature_2m_max,temperature_2m_min`
                + `&timezone=auto&forecast_days=2`;

            const aqiUrl =
                `https://air-quality-api.open-meteo.com/v1/air-quality`
                + `?latitude=${place.latitude}&longitude=${place.longitude}`
                + `&current=european_aqi`;

            const [wRes, aRes] = await Promise.all([
                fetch(weatherUrl),
                fetch(aqiUrl).catch(() => null)
            ]);
            const wData = await wRes.json();
            let aqiVal = null;
            if (aRes && aRes.ok) {
                const aData = await aRes.json();
                aqiVal = aData?.current?.european_aqi ?? null;
            }

            weatherState = {
                city: place.name,
                cur: wData.current,
                hourly: wData.hourly,
                daily: wData.daily,
                aqi: aqiVal
            };

            render();
        } catch (err) {
            condEl.textContent = "City not found";
            tempEl.textContent = "--";
            if (notify) window.playChime?.("error");
            if (window.showToast) {
                window.showToast(`Could not find "${cityQuery}"`, "alert-circle");
            }
        }
    }

    // Cycle weather mood preview (Live -> Sunny -> Rain -> Windy -> Cloudy -> Snow -> Fog -> Storm -> Night)
    moodBtn.addEventListener("click", () => {
        window.playChime?.("tick");
        const nextIdx = (MOOD_CYCLE.indexOf(moodOverride) + 1) % MOOD_CYCLE.length;
        moodOverride = MOOD_CYCLE[nextIdx];
        if (weatherState) {
            render();
        } else {
            renderSkyFx(moodOverride === "auto" ? "sun" : moodOverride);
            moodLabelEl.textContent = MOOD_NAMES[moodOverride];
        }
    });

    // Toggle °C / °F
    unitBtn.addEventListener("click", () => {
        unit = unit === "c" ? "f" : "c";
        try { localStorage.setItem(STORAGE_UNIT_KEY, unit); } catch (_) {}
        window.playChime?.("toggle");
        render();
        if (window.showToast) {
            window.showToast(`Switched to °${unit.toUpperCase()}`, "thermometer");
        }
    });

    // Change city inline modal
    cityBtn.addEventListener("click", async () => {
        if (!window.showInputModal) return;
        const result = await window.showInputModal({
            title: "Change City",
            message: "Enter a city for live weather, hourly outlook, and air quality.",
            submitText: "Update",
            fields: [
                {
                    name: "city",
                    label: "City name",
                    placeholder: "e.g. Jakarta, Tokyo, London",
                    value: currentCity,
                    required: true
                }
            ],
            chips: ["Jakarta", "Bandung", "Tokyo", "Seoul", "London", "Paris"],
            validate: (vals) => (!vals.city || !vals.city.trim()) ? "Please enter a city name." : ""
        });

        if (result && result.city && result.city.trim()) {
            currentCity = result.city.trim();
            try { localStorage.setItem(STORAGE_CITY_KEY, currentCity); } catch (_) {}
            fetchWeather(currentCity, true);
        }
    });

    // Init
    renderSkyFx(moodOverride === "auto" ? "sun" : moodOverride);
    fetchWeather(currentCity);
})();
