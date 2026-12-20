(function () {
    const STORAGE_CITY_KEY = "madwidgets-weather-card-city";
    const STORAGE_UNIT_KEY = "madwidgets-weather-card-unit";

    const shellEl = document.getElementById("wc-shell");
    const heroIconEl = document.getElementById("wc-hero-icon");
    const datetimeEl = document.getElementById("wc-datetime");
    const conditionEl = document.getElementById("wc-condition");
    const tempEl = document.getElementById("wc-temp");
    const unitToggleBtn = document.getElementById("wc-unit-toggle");
    const locationBtn = document.getElementById("wc-location-btn");
    const locationEl = document.getElementById("wc-location");
    const sunriseEl = document.getElementById("wc-sunrise");
    const sunsetEl = document.getElementById("wc-sunset");
    const daylightEl = document.getElementById("wc-daylight");
    const rainIconEl = document.getElementById("wc-rain-icon");
    const rainEl = document.getElementById("wc-rain");
    const humidityEl = document.getElementById("wc-humidity");
    const windEl = document.getElementById("wc-wind");
    const forecastEl = document.getElementById("wc-forecast");

    const params = new URLSearchParams(window.location.search);
    const paramUnit = (params.get("unit") || "").toLowerCase();
    let unit = (paramUnit === "f" || paramUnit === "c")
        ? paramUnit
        : (localStorage.getItem(STORAGE_UNIT_KEY) === "f" ? "f" : "c");

    let currentCity = (params.get("city") || "").trim()
        || localStorage.getItem(STORAGE_CITY_KEY)
        || "Jakarta";

    let weatherState = null;
    let selectedDayIdx = 0;
    let clockTimer = null;

    const WEATHER_MAP = {
        0:  { text: "Sunny",        kind: "sun" },
        1:  { text: "Mostly Clear", kind: "partly" },
        2:  { text: "Partly Cloudy", kind: "partly" },
        3:  { text: "Cloudy",       kind: "cloud" },
        45: { text: "Foggy",        kind: "fog" },
        48: { text: "Rime Fog",     kind: "fog" },
        51: { text: "Drizzle",      kind: "drizzle" },
        53: { text: "Drizzle",      kind: "drizzle" },
        55: { text: "Heavy Drizzle", kind: "rain" },
        56: { text: "Freezing Drizzle", kind: "drizzle" },
        57: { text: "Freezing Drizzle", kind: "rain" },
        61: { text: "Light Rain",   kind: "rain" },
        63: { text: "Rain",         kind: "rain" },
        65: { text: "Heavy Rain",   kind: "rain" },
        66: { text: "Freezing Rain", kind: "rain" },
        67: { text: "Freezing Rain", kind: "rain" },
        71: { text: "Light Snow",   kind: "snow" },
        73: { text: "Snow",         kind: "snow" },
        75: { text: "Heavy Snow",   kind: "snow" },
        77: { text: "Snow Grains",  kind: "snow" },
        80: { text: "Showers",      kind: "rain" },
        81: { text: "Showers",      kind: "rain" },
        82: { text: "Heavy Showers", kind: "rain" },
        85: { text: "Snow Showers", kind: "snow" },
        86: { text: "Snow Showers", kind: "snow" },
        95: { text: "Thunderstorm", kind: "storm" },
        96: { text: "Storm & Hail", kind: "storm" },
        99: { text: "Severe Storm", kind: "storm" }
    };

    function getMeta(code, isDay) {
        const base = WEATHER_MAP[code] || { text: "Cloudy", kind: "cloud" };
        if (isDay === 0 && base.kind === "sun") {
            return { text: "Clear", kind: "moon" };
        }
        return base;
    }

    // Soft 3D layered SVG weather icons inspired by sleek bento glass weather tiles
    function buildWeatherSvg(kind, uid) {
        const s = `wc_${uid}`;

        const sunGlowDefs = `
            <radialGradient id="${s}_sg" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#FFA928" stop-opacity="0.55"/>
                <stop offset="55%" stop-color="#FF8A1A" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#FF8A1A" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="${s}_sun" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stop-color="#FFE169"/>
                <stop offset="55%" stop-color="#FFA724"/>
                <stop offset="100%" stop-color="#F07210"/>
            </radialGradient>
        `;

        const cloudLightDefs = `
            <linearGradient id="${s}_cl1" x1="20%" y1="10%" x2="75%" y2="95%">
                <stop offset="0%" stop-color="#FFFFFF"/>
                <stop offset="68%" stop-color="#ECEEF1"/>
                <stop offset="100%" stop-color="#B9C0C8"/>
            </linearGradient>
            <linearGradient id="${s}_cl2" x1="15%" y1="15%" x2="80%" y2="95%">
                <stop offset="0%" stop-color="#C8CFD6"/>
                <stop offset="100%" stop-color="#8B949E"/>
            </linearGradient>
        `;

        const cloudDarkDefs = `
            <linearGradient id="${s}_cd1" x1="20%" y1="10%" x2="80%" y2="95%">
                <stop offset="0%" stop-color="#9CA5AE"/>
                <stop offset="60%" stop-color="#6F7780"/>
                <stop offset="100%" stop-color="#4A5158"/>
            </linearGradient>
            <linearGradient id="${s}_cd2" x1="20%" y1="10%" x2="80%" y2="95%">
                <stop offset="0%" stop-color="#C3CBD3"/>
                <stop offset="100%" stop-color="#848D96"/>
            </linearGradient>
        `;

        const cloudShape = (fillId, transform = "") => `
            <g transform="${transform}">
                <path d="M16 40h28a9.5 9.5 0 0 0 1.4-18.9A13.5 13.5 0 0 0 19.6 18a11 11 0 0 0-3.6 22Z" fill="url(#${fillId})"/>
            </g>
        `;

        switch (kind) {
            case "sun":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>${sunGlowDefs}</defs>
                        <circle cx="32" cy="28" r="24" fill="url(#${s}_sg)"/>
                        <circle cx="32" cy="28" r="14.5" fill="url(#${s}_sun)"/>
                    </svg>`;
            case "moon":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <radialGradient id="${s}_mg" cx="50%" cy="50%" r="50%">
                                <stop offset="0%" stop-color="#DCE4FF" stop-opacity="0.32"/>
                                <stop offset="100%" stop-color="#DCE4FF" stop-opacity="0"/>
                            </radialGradient>
                            <linearGradient id="${s}_mn" x1="20%" y1="10%" x2="80%" y2="90%">
                                <stop offset="0%" stop-color="#FFFFFF"/>
                                <stop offset="100%" stop-color="#A8B5C9"/>
                            </linearGradient>
                        </defs>
                        <circle cx="32" cy="28" r="22" fill="url(#${s}_mg)"/>
                        <path d="M36 14a14 14 0 1 0 12 21.2A12 12 0 0 1 36 14Z" fill="url(#${s}_mn)"/>
                    </svg>`;
            case "partly":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>${sunGlowDefs}${cloudLightDefs}</defs>
                        <circle cx="37" cy="22" r="18" fill="url(#${s}_sg)"/>
                        <circle cx="36" cy="22" r="11.5" fill="url(#${s}_sun)"/>
                        ${cloudShape(`${s}_cl2`, "translate(10 10) scale(0.86)")}
                        ${cloudShape(`${s}_cl1`, "translate(-2 6) scale(0.95)")}
                    </svg>`;
            case "cloud":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>${cloudLightDefs}</defs>
                        ${cloudShape(`${s}_cl2`, "translate(11 4) scale(0.86)")}
                        ${cloudShape(`${s}_cl1`, "translate(-1 8) scale(0.96)")}
                    </svg>`;
            case "fog":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>${cloudLightDefs}</defs>
                        ${cloudShape(`${s}_cl1`, "translate(2 2) scale(0.9)")}
                        <rect x="11" y="40" width="42" height="3.2" rx="1.6" fill="#AEB6BF" opacity="0.8"/>
                        <rect x="17" y="46" width="30" height="3" rx="1.5" fill="#9AA3AD" opacity="0.65"/>
                    </svg>`;
            case "drizzle":
            case "rain":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>${cloudDarkDefs}</defs>
                        ${cloudShape(`${s}_cd2`, "translate(12 2) scale(0.76)")}
                        ${cloudShape(`${s}_cd1`, "translate(1 5) scale(0.95)")}
                        <g stroke="#7C858E" stroke-width="2.1" stroke-linecap="round" opacity="0.85">
                            <line x1="21" y1="45" x2="18.5" y2="50.5"/>
                            <line x1="29" y1="45" x2="26.5" y2="51.5"/>
                            <line x1="37" y1="45" x2="34.5" y2="50.5"/>
                            ${kind === "rain" ? `<line x1="44" y1="44" x2="41.8" y2="49.5"/>` : ""}
                        </g>
                    </svg>`;
            case "snow":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>${cloudLightDefs}</defs>
                        ${cloudShape(`${s}_cl1`, "translate(2 3) scale(0.94)")}
                        <circle cx="20" cy="46" r="2.2" fill="#D2E4F5"/>
                        <circle cx="31" cy="49" r="2.2" fill="#E3F0FC"/>
                        <circle cx="42" cy="46" r="2.2" fill="#D2E4F5"/>
                    </svg>`;
            case "storm":
                return `
                    <svg viewBox="0 0 64 56" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            ${cloudDarkDefs}
                            <linearGradient id="${s}_bolt" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stop-color="#FFE169"/>
                                <stop offset="100%" stop-color="#FF9418"/>
                            </linearGradient>
                        </defs>
                        ${cloudShape(`${s}_cd2`, "translate(12 2) scale(0.76)")}
                        ${cloudShape(`${s}_cd1`, "translate(1 4) scale(0.94)")}
                        <path d="M33 38h-6.5l-2.5 7.5h4.2L26 53.5l9.5-9.5h-4.6L33 38Z" fill="url(#${s}_bolt)"/>
                    </svg>`;
            default:
                return buildWeatherSvg("cloud", uid);
        }
    }

    function formatTemp(celsius, withUnit = false) {
        const val = unit === "f" ? (celsius * 9) / 5 + 32 : celsius;
        const rounded = Math.round(val);
        return withUnit ? `${rounded}°${unit.toUpperCase()}` : `${rounded}°`;
    }

    function formatWind(kmh) {
        if (unit === "f") {
            return `${Math.round(kmh * 0.621371)} mph`;
        }
        return `${Math.round(kmh)} km/h`;
    }

    function formatSunTime(isoLocal) {
        if (!isoLocal || !isoLocal.includes("T")) return "--:--";
        const timePart = isoLocal.split("T")[1];
        const [hStr, mStr] = timePart.split(":");
        let h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        const period = h >= 12 ? "pm" : "am";
        h = h % 12 || 12;
        return `${h}:${String(m).padStart(2, "0")} ${period}`;
    }

    function calcDaylight(sunriseIso, sunsetIso) {
        if (!sunriseIso || !sunsetIso) return "-- h -- m";
        const parseMinutes = (iso) => {
            const [h, m] = iso.split("T")[1].split(":").map(Number);
            return h * 60 + m;
        };
        const diff = parseMinutes(sunsetIso) - parseMinutes(sunriseIso);
        if (isNaN(diff) || diff < 0) return "-- h -- m";
        const hrs = Math.floor(diff / 60);
        const mins = diff % 60;
        return `${hrs} h ${mins} m`;
    }

    function formatCityDateTime(tz) {
        try {
            const now = new Date();
            const weekday = now.toLocaleDateString("en-US", { weekday: "long", timeZone: tz });
            const clock = now.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
                timeZone: tz
            });
            return `${weekday}, ${clock}`;
        } catch (_) {
            const now = new Date();
            const weekday = now.toLocaleDateString("en-US", { weekday: "long" });
            const clock = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
            return `${weekday}, ${clock}`;
        }
    }

    function getShortDayName(dateIso, idx) {
        if (idx === 0) return "Today";
        const [y, m, d] = dateIso.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        return dt.toLocaleDateString("en-US", { weekday: "short" });
    }

    function renderMetricsForSelection() {
        if (!weatherState) return;
        const { cur, daily } = weatherState;
        const rainProb = daily.precipitation_probability_max?.[selectedDayIdx] ?? 0;
        const windVal = selectedDayIdx === 0
            ? cur.wind_speed_10m
            : (daily.wind_speed_10m_max?.[selectedDayIdx] ?? cur.wind_speed_10m);
        const humVal = selectedDayIdx === 0
            ? cur.relative_humidity_2m
            : (daily.relative_humidity_2m_mean?.[selectedDayIdx] ?? cur.relative_humidity_2m);

        rainEl.textContent = `${Math.round(rainProb)}%`;
        humidityEl.textContent = `${Math.round(humVal)}%`;
        windEl.textContent = formatWind(windVal);
        rainIconEl.innerHTML = buildWeatherSvg("rain", "metric_rain");
    }

    function renderWeather() {
        if (!weatherState) return;
        const { placeName, timezone, cur, daily } = weatherState;

        datetimeEl.textContent = formatCityDateTime(timezone);
        locationEl.textContent = placeName;

        const meta = getMeta(cur.weather_code, cur.is_day);
        heroIconEl.innerHTML = buildWeatherSvg(meta.kind, "hero");
        conditionEl.textContent = meta.text;
        tempEl.textContent = formatTemp(cur.temperature_2m, true);

        const sunrise = daily.sunrise?.[selectedDayIdx] || daily.sunrise?.[0];
        const sunset = daily.sunset?.[selectedDayIdx] || daily.sunset?.[0];
        sunriseEl.textContent = formatSunTime(sunrise);
        sunsetEl.textContent = formatSunTime(sunset);
        daylightEl.textContent = calcDaylight(sunrise, sunset);

        renderMetricsForSelection();

        // Render 7-day forecast pills
        forecastEl.innerHTML = "";
        const total = Math.min(7, daily.time.length);
        for (let i = 0; i < total; i++) {
            const dMeta = getMeta(daily.weather_code[i], 1);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "wc-day-card"
                + (i === 0 ? " is-today" : "")
                + (i === selectedDayIdx ? " active" : "");
            btn.setAttribute("role", "listitem");
            btn.title = `${getShortDayName(daily.time[i], i)}: ${dMeta.text} · Rain ${Math.round(daily.precipitation_probability_max?.[i] ?? 0)}%`;
            btn.innerHTML = `
                <span class="wc-day-label">${getShortDayName(daily.time[i], i)}</span>
                <span class="wc-day-icon">${buildWeatherSvg(dMeta.kind, `d${i}`)}</span>
                <span class="wc-day-temps">
                    <span class="wc-temp-hi">${formatTemp(daily.temperature_2m_max[i])}</span>
                    <span class="wc-temp-lo">${formatTemp(daily.temperature_2m_min[i])}</span>
                </span>
            `;
            btn.addEventListener("click", () => {
                window.playChime?.("tick");
                selectedDayIdx = i;
                renderWeather();
            });
            forecastEl.appendChild(btn);
        }

        if (window.lucide) window.lucide.createIcons();
    }

    async function loadWeather(cityQuery, notify = false) {
        shellEl.classList.add("is-loading");
        try {
            const geoRes = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en`
            );
            const geoData = await geoRes.json();

            if (!geoData.results || geoData.results.length === 0) {
                throw new Error("City not found");
            }

            const place = geoData.results[0];
            const placeName = place.country ? `${place.name}, ${place.country}` : place.name;

            const weatherUrl =
                `https://api.open-meteo.com/v1/forecast`
                + `?latitude=${place.latitude}&longitude=${place.longitude}`
                + `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,is_day`
                + `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,wind_speed_10m_max,relative_humidity_2m_mean`
                + `&timezone=auto&forecast_days=7`;

            const wRes = await fetch(weatherUrl);
            const wData = await wRes.json();

            weatherState = {
                placeName,
                timezone: wData.timezone || place.timezone || undefined,
                cur: wData.current,
                daily: wData.daily
            };
            selectedDayIdx = 0;

            clearInterval(clockTimer);
            clockTimer = setInterval(() => {
                if (weatherState) {
                    datetimeEl.textContent = formatCityDateTime(weatherState.timezone);
                }
            }, 30000);

            renderWeather();
            if (notify) window.playChime?.("success");
        } catch (err) {
            conditionEl.textContent = "Not found";
            tempEl.textContent = `--°${unit.toUpperCase()}`;
            datetimeEl.textContent = "Try another city";
            heroIconEl.innerHTML = buildWeatherSvg("cloud", "err");
            rainIconEl.innerHTML = buildWeatherSvg("rain", "err_rain");
            if (notify) window.playChime?.("error");
            if (window.showToast) {
                window.showToast(`Could not find "${cityQuery}"`, "alert-circle");
            }
        } finally {
            shellEl.classList.remove("is-loading");
        }
    }

    // Toggle °C / °F when clicking the condition/temp headline
    unitToggleBtn.addEventListener("click", () => {
        unit = unit === "c" ? "f" : "c";
        try { localStorage.setItem(STORAGE_UNIT_KEY, unit); } catch (_) {}
        window.playChime?.("toggle");
        renderWeather();
        if (window.showToast) {
            window.showToast(`Switched to °${unit.toUpperCase()}`, "thermometer");
        }
    });

    // Change city via inline modal
    locationBtn.addEventListener("click", async () => {
        if (!window.showInputModal) return;
        const result = await window.showInputModal({
            title: "Change City",
            message: "Enter any city name to update live weather and 7-day forecast.",
            submitText: "Update",
            fields: [
                {
                    name: "city",
                    label: "City name",
                    placeholder: "e.g. Kyiv, Tokyo, Jakarta",
                    value: currentCity,
                    required: true
                }
            ],
            chips: ["Jakarta", "Kyiv", "Tokyo", "London", "Seoul", "New York"],
            validate: (vals) => (!vals.city || !vals.city.trim()) ? "Please enter a city name." : ""
        });

        if (result && result.city && result.city.trim()) {
            currentCity = result.city.trim();
            try { localStorage.setItem(STORAGE_CITY_KEY, currentCity); } catch (_) {}
            loadWeather(currentCity, true);
        }
    });

    // Initial render
    rainIconEl.innerHTML = buildWeatherSvg("rain", "init_rain");
    heroIconEl.innerHTML = buildWeatherSvg("partly", "init_hero");
    loadWeather(currentCity);
})();
