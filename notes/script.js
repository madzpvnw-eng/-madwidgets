const STORAGE_KEY = "madwidgets-notes-content";
const noteInput = document.getElementById("note-input");
const saveStatus = document.getElementById("save-status");
const wordCountEl = document.getElementById("word-count");
const charCountEl = document.getElementById("char-count");
const copyNoteBtn = document.getElementById("copy-note-btn");
const clearNoteBtn = document.getElementById("clear-note-btn");

// Load existing note
try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) noteInput.value = saved;
} catch (_) {}

function updateStats() {
    const text = noteInput.value;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;

    wordCountEl.textContent = `${words} word${words === 1 ? "" : "s"}`;
    charCountEl.textContent = `${chars} char${chars === 1 ? "" : "s"}`;
}

let saveTimeout = null;
function handleInput() {
    updateStats();
    saveStatus.innerHTML = `<span class="save-dot" style="background: var(--warning)"></span><span>Saving...</span>`;
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
        try {
            localStorage.setItem(STORAGE_KEY, noteInput.value);
            saveStatus.innerHTML = `<span class="save-dot" style="background: var(--success)"></span><span>All changes saved</span>`;
        } catch (_) {}
    }, 400);
}

noteInput.addEventListener("input", handleInput);

copyNoteBtn.addEventListener("click", () => {
    window.copyTextSafe?.(noteInput.value, "Note copied to clipboard!");
});

clearNoteBtn.addEventListener("click", async () => {
    if (!noteInput.value) return;
    const ok = await window.showConfirmModal({
        title: "Clear note?",
        message: "This will delete everything currently written in this note.",
        confirmText: "Clear Note",
        danger: true
    });
    if (ok) {
        noteInput.value = "";
        handleInput();
        window.playChime?.("tick");
        window.showToast?.("Note cleared", "check");
    }
});

updateStats();
