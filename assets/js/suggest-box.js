import { submitSuggestion, getDisabledWidgets } from './firebase-client.js';

const openBtn = document.getElementById('open-suggest-btn');
const backdrop = document.getElementById('suggest-modal');
const closeBtn = document.getElementById('suggest-close');
const cancelBtn = document.getElementById('suggest-cancel');
const form = document.getElementById('suggest-form');
const nameInput = document.getElementById('suggest-name');
const msgInput = document.getElementById('suggest-message');
const charCountEl = document.getElementById('suggest-char-count');
const errorEl = document.getElementById('suggest-error');
const submitBtn = document.getElementById('suggest-submit');
const catGroup = document.getElementById('suggest-cats');
const secretTrigger = document.getElementById('secret-admin-trigger');

let selectedCategory = 'widget-idea';

function openModal() {
    if (!backdrop) return;
    errorEl.hidden = true;
    backdrop.hidden = false;
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (window.lucide) window.lucide.createIcons();
    requestAnimationFrame(() => backdrop.classList.add('open'));
    setTimeout(() => msgInput?.focus(), 80);
}

function closeModal() {
    if (!backdrop) return;
    backdrop.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => {
        backdrop.hidden = true;
        backdrop.setAttribute('aria-hidden', 'true');
    }, 180);
}

if (openBtn) openBtn.addEventListener('click', openModal);
if (closeBtn) closeBtn.addEventListener('click', closeModal);
if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
if (backdrop) {
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
        closeModal();
    }
    // Hidden admin shortcut: Ctrl+Shift+A or Cmd+Shift+A
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
            e.preventDefault();
            window.location.href = 'admin/index.html';
        }
    }
});

// Hidden admin trigger: tap "© 2026 Mad" 5 times within 2.5 seconds
if (secretTrigger) {
    let taps = 0;
    let tapTimer = null;
    secretTrigger.addEventListener('click', () => {
        taps++;
        clearTimeout(tapTimer);
        if (taps >= 5) {
            taps = 0;
            window.location.href = 'admin/index.html';
            return;
        }
        tapTimer = setTimeout(() => { taps = 0; }, 2500);
    });
}

const CAT_PLACEHOLDERS = {
    'widget-idea': "Describe the widget or improvement you'd love to see...",
    'quote': 'Write a quote and optionally the author (e.g. "Stay curious." — Author)...',
    'bug': 'Tell us what went wrong and which widget it happened on...',
    'design': 'Share a style, color, or layout idea...',
    'other': 'Share any thought or feedback with MadWidgets...'
};

if (catGroup) {
    catGroup.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
            catGroup.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            selectedCategory = btn.dataset.cat;
            if (msgInput && CAT_PLACEHOLDERS[selectedCategory]) {
                msgInput.placeholder = CAT_PLACEHOLDERS[selectedCategory];
            }
        });
    });
}

// Fetch admin-disabled widgets once per catalog load (1 Firestore read)
getDisabledWidgets().then((slugs) => {
    if (typeof window.setDisabledWidgets === 'function') {
        window.setDisabledWidgets(slugs);
    }
}).catch(() => {});

if (msgInput && charCountEl) {
    msgInput.addEventListener('input', () => {
        charCountEl.textContent = `${msgInput.value.length}/1000`;
        if (!errorEl.hidden) errorEl.hidden = true;
    });
}

if (form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = msgInput.value.trim();
        const name = nameInput.value.trim();

        if (message.length < 5) {
            errorEl.textContent = 'Please write at least 5 characters.';
            errorEl.hidden = false;
            window.playChime?.('error');
            return;
        }

        errorEl.hidden = true;
        submitBtn.disabled = true;
        const originalLabel = submitBtn.innerHTML;
        submitBtn.textContent = 'Sending...';

        try {
            await submitSuggestion({
                name,
                category: selectedCategory,
                message
            });
            form.reset();
            selectedCategory = 'widget-idea';
            catGroup?.querySelectorAll('button').forEach((b) => {
                b.classList.toggle('active', b.dataset.cat === 'widget-idea');
            });
            if (charCountEl) charCountEl.textContent = '0/1000';
            closeModal();
            window.playChime?.('success');
            window.showToast?.('Thank you! Your suggestion has been sent.', 'check');
        } catch (err) {
            errorEl.textContent = 'Could not send right now. Please try again.';
            errorEl.hidden = false;
            window.playChime?.('error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalLabel;
            if (window.lucide) window.lucide.createIcons();
        }
    });
}
