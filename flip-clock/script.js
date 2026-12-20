const hoursUnit = {
    flap: document.getElementById("hours-flap"),
    top: document.getElementById("hours-top"),
    bottom: document.getElementById("hours-bottom"),
    flipTop: document.getElementById("hours-flip-top"),
    flipBottom: document.getElementById("hours-flip-bottom"),
    value: ""
};

const minutesUnit = {
    flap: document.getElementById("minutes-flap"),
    top: document.getElementById("minutes-top"),
    bottom: document.getElementById("minutes-bottom"),
    flipTop: document.getElementById("minutes-flip-top"),
    flipBottom: document.getElementById("minutes-flip-bottom"),
    value: ""
};

const secondsUnit = {
    flap: document.getElementById("seconds-flap"),
    top: document.getElementById("seconds-top"),
    bottom: document.getElementById("seconds-bottom"),
    flipTop: document.getElementById("seconds-flip-top"),
    flipBottom: document.getElementById("seconds-flip-bottom"),
    value: ""
};

const secUnit = document.getElementById("sec-unit");
const secDots = document.getElementById("sec-dots");

const ampmIndicator = document.getElementById("flip-ampm");
const flipDate = document.getElementById("flip-date");

const ampmToggle = document.getElementById("ampm-toggle");
const secToggle = document.getElementById("sec-toggle");

const flipParams = new URLSearchParams(window.location.search);
let is24Hour = flipParams.has("format")
    ? flipParams.get("format").toLowerCase() !== "12h"
    : localStorage.getItem("flip-24h") !== "false";
let showSeconds = flipParams.has("sec")
    ? flipParams.get("sec") !== "0" && flipParams.get("sec") !== "false"
    : localStorage.getItem("flip-sec") !== "false";

ampmToggle.textContent = is24Hour ? "24H" : "12H";
ampmToggle.classList.toggle("active", is24Hour);
secToggle.classList.toggle("active", showSeconds);

if (!showSeconds) {
    secUnit.style.display = "none";
    secDots.style.display = "none";
}

ampmToggle.addEventListener("click", () => {
    is24Hour = !is24Hour;
    localStorage.setItem("flip-24h", is24Hour);
    ampmToggle.textContent = is24Hour ? "24H" : "12H";
    ampmToggle.classList.toggle("active", is24Hour);
    window.playChime?.("toggle");
    updateFlipClock();
});

secToggle.addEventListener("click", () => {
    showSeconds = !showSeconds;
    localStorage.setItem("flip-sec", showSeconds);
    secToggle.classList.toggle("active", showSeconds);
    secUnit.style.display = showSeconds ? "flex" : "none";
    secDots.style.display = showSeconds ? "block" : "none";
    window.playChime?.("toggle");
    updateFlipClock();
});

function setFlapValue(unit, nextValue) {
    if (unit.value === nextValue) return;

    const prevValue = unit.value;
    unit.value = nextValue;

    // First render: set immediately without animation
    if (prevValue === "") {
        unit.top.textContent = nextValue;
        unit.bottom.textContent = nextValue;
        unit.flipTop.textContent = nextValue;
        unit.flipBottom.textContent = nextValue;
        return;
    }

    // Cancel any in-progress flip cleanly
    if (unit._flipTimer) {
        clearTimeout(unit._flipTimer);
        unit._flipTimer = null;
    }

    // Prepare split-flap layers:
    // - static top reveals the NEW value underneath
    // - static bottom keeps the OLD value until the falling flap lands
    // - flipping top holds OLD value and falls 0 -> -90deg
    // - flipping bottom holds NEW value and unfolds 90 -> 0deg
    unit.top.textContent = nextValue;
    unit.bottom.textContent = prevValue;
    unit.flipTop.textContent = prevValue;
    unit.flipBottom.textContent = nextValue;

    unit.flap.classList.remove("flipping");
    void unit.flap.offsetWidth; // trigger reflow for restart
    unit.flap.classList.add("flipping");

    unit._flipTimer = setTimeout(() => {
        unit.bottom.textContent = nextValue;
        unit.flap.classList.remove("flipping");
        unit._flipTimer = null;
    }, 510);
}

function updateFlipClock() {
    const now = new Date();
    let hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    if (!is24Hour) {
        ampmIndicator.hidden = false;
        ampmIndicator.textContent = hours >= 12 ? "PM" : "AM";
        hours = hours % 12 || 12;
    } else {
        ampmIndicator.hidden = true;
    }

    const hStr = String(hours).padStart(2, "0");
    const mStr = String(minutes).padStart(2, "0");
    const sStr = String(seconds).padStart(2, "0");

    setFlapValue(hoursUnit, hStr);
    setFlapValue(minutesUnit, mStr);

    if (showSeconds) {
        setFlapValue(secondsUnit, sStr);
    }

    flipDate.textContent = now.toLocaleDateString("en-US", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

updateFlipClock();
setInterval(updateFlipClock, 1000);