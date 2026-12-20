(function () {
    const STORAGE_KEY = "madwidgets-quote-note-v1";

    const quotes = [
        { text: "Success is the sum of small efforts repeated day after day.", author: "Robert Collier", category: "HABIT" },
        { text: "Make it simple, but significant.", author: "Don Draper", category: "DESIGN" },
        { text: "Simplicity is prerequisite for reliability.", author: "Edsger W. Dijkstra", category: "WISDOM" },
        { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson", category: "MOMENTUM" },
        { text: "The future depends on what you do today.", author: "Mahatma Gandhi", category: "FOCUS" },
        { text: "Stay hungry. Stay foolish.", author: "Steve Jobs", category: "MINDSET" },
        { text: "Small progress is still progress.", author: "Anonymous", category: "GROWTH" },
        { text: "Discipline beats motivation every single time.", author: "Anonymous", category: "DISCIPLINE" },
        { text: "Your only limit is your mind.", author: "Anonymous", category: "COURAGE" },
        { text: "Action is the foundational key to all success.", author: "Pablo Picasso", category: "CREATIVITY" },
        { text: "Focus is a muscle. The more you practice, the stronger it gets.", author: "Cal Newport", category: "DEEP WORK" },
        { text: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt", category: "GRIT" },
        { text: "It always seems impossible until it's done.", author: "Nelson Mandela", category: "PERSISTENCE" },
        { text: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear", category: "SYSTEMS" },
        { text: "Live as if you were to die tomorrow. Learn as if you were to live forever.", author: "Mahatma Gandhi", category: "WISDOM" }
    ];

    const NOTE_LAYOUTS = {
        cream: "folder",
        amber: "folder",
        yellow: "memo",
        blue: "memo"
    };
    const VALID_NOTES = Object.keys(NOTE_LAYOUTS);
    const WEEK_LABELS = ["S", "M", "T", "W", "TH", "F", "S"];

    const noteEl = document.getElementById("qn-note");
    const quoteEl = document.getElementById("quote");
    const authorEl = document.getElementById("author");
    const categoryEl = document.getElementById("quote-category");
    const newQuoteBtn = document.getElementById("new-quote");
    const memoNewBtn = document.getElementById("memo-new-btn");
    const copyQuoteBtn = document.getElementById("copy-quote-btn");
    const saveTabBtn = document.getElementById("save-tab-btn");
    const saveTabLabel = document.getElementById("save-tab-label");
    const quoteBox = document.getElementById("quote-box");
    const dateValEl = document.getElementById("qn-date-val");
    const weekStripEl = document.getElementById("qn-week-strip");
    const swatches = document.querySelectorAll(".qn-sw");

    function loadNoteTheme() {
        const param = (new URLSearchParams(window.location.search).get("note") || "").toLowerCase();
        if (VALID_NOTES.includes(param)) return param;
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (VALID_NOTES.includes(saved)) return saved;
        } catch (_) {}
        return "cream";
    }

    function applyNoteTheme(key, save = true) {
        if (!VALID_NOTES.includes(key)) return;
        noteEl.setAttribute("data-note", key);
        noteEl.setAttribute("data-layout", NOTE_LAYOUTS[key]);
        swatches.forEach((sw) => {
            sw.classList.toggle("active", sw.dataset.note === key);
        });
        if (save) {
            try { localStorage.setItem(STORAGE_KEY, key); } catch (_) {}
        }
    }

    function renderMemoHeader() {
        const now = new Date();
        const dayIdx = now.getDay();
        const formatted = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        dateValEl.textContent = formatted;

        weekStripEl.innerHTML = "";
        WEEK_LABELS.forEach((lbl, idx) => {
            const span = document.createElement("span");
            span.className = "qn-wd" + (idx === dayIdx ? " is-today" : "");
            span.textContent = lbl;
            weekStripEl.appendChild(span);
            if (idx < WEEK_LABELS.length - 1) {
                const sep = document.createElement("span");
                sep.className = "qn-wd-sep";
                sep.textContent = "|";
                weekStripEl.appendChild(sep);
            }
        });
    }

    let lastIndex = -1;
    let saveLabelTimer = null;

    function displayQuote() {
        let index;
        do {
            index = Math.floor(Math.random() * quotes.length);
        } while (index === lastIndex && quotes.length > 1);

        lastIndex = index;
        const item = quotes[index];

        quoteBox.classList.add("fade-out");
        setTimeout(() => {
            quoteEl.textContent = `“${item.text}”`;
            authorEl.textContent = `— ${item.author}`;
            categoryEl.textContent = item.category;
            quoteBox.classList.remove("fade-out");
        }, 180);
    }

    function copyCurrentQuote(fromFolderTab = false) {
        const textToCopy = `${quoteEl.textContent} ${authorEl.textContent}`;
        window.copyTextSafe?.(textToCopy, "Quote copied to clipboard!");
        if (fromFolderTab) {
            clearTimeout(saveLabelTimer);
            saveTabLabel.textContent = "SAVED";
            saveLabelTimer = setTimeout(() => {
                saveTabLabel.textContent = "SAVE THIS";
            }, 1400);
        }
    }

    // Interactions
    swatches.forEach((sw) => {
        sw.addEventListener("click", () => {
            const key = sw.dataset.note;
            if (noteEl.getAttribute("data-note") === key) return;
            applyNoteTheme(key, true);
            window.playChime?.("toggle");
        });
    });

    newQuoteBtn.addEventListener("click", () => {
        window.playChime?.("tick");
        displayQuote();
    });

    memoNewBtn.addEventListener("click", () => {
        window.playChime?.("tick");
        displayQuote();
    });

    copyQuoteBtn.addEventListener("click", () => copyCurrentQuote(false));
    saveTabBtn.addEventListener("click", () => copyCurrentQuote(true));

    // Initialize instantly with built-in quotes
    applyNoteTheme(loadNoteTheme(), false);
    renderMemoHeader();
    displayQuote();
    if (window.lucide && typeof window.lucide.createIcons === "function") {
        window.lucide.createIcons();
    }

    // Merge active custom quotes added by admin from Firestore (one-time read)
    import("../assets/js/firebase-client.js")
        .then((mod) => mod.fetchActiveQuotes(100))
        .then((remote) => {
            if (!Array.isArray(remote) || remote.length === 0) return;
            const seen = new Set(quotes.map((q) => q.text.trim().toLowerCase()));
            let added = 0;
            remote.forEach((q) => {
                const text = String(q.text || "").trim();
                if (!text || seen.has(text.toLowerCase())) return;
                seen.add(text.toLowerCase());
                quotes.push({
                    text,
                    author: String(q.author || "Anonymous").trim() || "Anonymous",
                    category: String(q.category || "INSPIRE").trim().toUpperCase() || "INSPIRE"
                });
                added++;
            });
            // Keep default quote seamless; custom quotes automatically join rotation
            if (added > 0 && lastIndex === -1) displayQuote();
        })
        .catch(() => {});
})();