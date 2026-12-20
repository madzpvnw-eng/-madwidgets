import {
    ADMIN_EMAIL,
    isVerifiedAdmin,
    observeAuth,
    signInAdmin,
    signOutAdmin,
    fetchSuggestions,
    updateSuggestion,
    deleteSuggestionById,
    fetchAllQuotes,
    createQuote,
    updateQuote,
    deleteQuoteById,
    getDisabledWidgets,
    saveDisabledWidgets
} from '../assets/js/firebase-client.js';

const loadingEl = document.getElementById('adm-loading');
const signinEl = document.getElementById('adm-signin');
const deniedEl = document.getElementById('adm-denied');
const dashboardEl = document.getElementById('adm-dashboard');
const signoutBtn = document.getElementById('adm-signout-btn');
const googleBtn = document.getElementById('adm-google-btn');
const switchBtn = document.getElementById('adm-switch-btn');
const authErrorEl = document.getElementById('adm-auth-error');
const deniedMsgEl = document.getElementById('adm-denied-msg');
const accountLabelEl = document.getElementById('adm-account-label');
const refreshBtn = document.getElementById('adm-refresh-btn');

const mainTabsEl = document.getElementById('adm-main-tabs');
const secSuggestions = document.getElementById('sec-suggestions');
const secQuotes = document.getElementById('sec-quotes');
const secWidgets = document.getElementById('sec-widgets');

// Suggestions refs
const statTotalEl = document.getElementById('stat-total');
const statNewEl = document.getElementById('stat-new');
const statPlannedEl = document.getElementById('stat-planned');
const statDoneEl = document.getElementById('stat-done');
const statusTabsEl = document.getElementById('adm-status-tabs');
const catFilterEl = document.getElementById('adm-cat-filter');
const searchInputEl = document.getElementById('adm-search-input');
const listEl = document.getElementById('adm-list');
const emptyEl = document.getElementById('adm-empty');

// Quotes refs
const quoteFormEl = document.getElementById('adm-quote-form');
const qSourceTagEl = document.getElementById('adm-q-source-tag');
const qTextInput = document.getElementById('adm-q-text');
const qAuthorInput = document.getElementById('adm-q-author');
const qCatInput = document.getElementById('adm-q-cat');
const qSubmitBtn = document.getElementById('adm-q-submit');
const qErrorEl = document.getElementById('adm-q-error');
const qCountEl = document.getElementById('adm-q-count');
const quotesListEl = document.getElementById('adm-quotes-list');
const quotesEmptyEl = document.getElementById('adm-quotes-empty');

// Widgets refs
const wCountEl = document.getElementById('adm-w-count');
const wSearchEl = document.getElementById('adm-w-search');
const widgetsGridEl = document.getElementById('adm-widgets-grid');

const CATEGORY_LABELS = {
    'widget-idea': 'Widget Idea',
    'quote': 'Quote',
    'bug': 'Bug Report',
    'design': 'Design',
    'other': 'Other'
};

let allItems = [];
let allQuotes = [];
let disabledSlugs = new Set();
let statusFilter = 'all';
let activeSection = 'suggestions';
let pendingSuggestionId = null;

function showView(name) {
    loadingEl.hidden = name !== 'loading';
    signinEl.hidden = name !== 'signin';
    deniedEl.hidden = name !== 'denied';
    dashboardEl.hidden = name !== 'dashboard';
    signoutBtn.hidden = name === 'loading' || name === 'signin';
    if (window.lucide) window.lucide.createIcons();
}

function switchSection(section) {
    activeSection = section;
    mainTabsEl.querySelectorAll('button').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.section === section);
    });
    secSuggestions.hidden = section !== 'suggestions';
    secQuotes.hidden = section !== 'quotes';
    secWidgets.hidden = section !== 'widgets';
    if (window.lucide) window.lucide.createIcons();
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatDate(ts) {
    try {
        const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : (ts ? new Date(ts) : null);
        if (!d || isNaN(d.getTime())) return 'Just now';
        return d.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (_) {
        return 'Just now';
    }
}

function parseQuoteSuggestion(rawMsg, fallbackName) {
    const trimmed = String(rawMsg || '').trim();
    const match = trimmed.match(/^["“]?([\s\S]+?)["”]?\s*(?:—|–|-)\s*([^\n—–-]{1,80})$/);
    if (match) {
        return {
            text: match[1].trim().slice(0, 280),
            author: match[2].trim().slice(0, 80)
        };
    }
    return {
        text: trimmed.replace(/^["“]|["”]$/g, '').trim().slice(0, 280),
        author: (fallbackName || '').trim().slice(0, 80) || 'Anonymous'
    };
}

function getWidgetSlug(w) {
    return (w.link || '').split('/')[0];
}

// ==========================================
// SUGGESTIONS SECTION
// ==========================================
function updateStats() {
    statTotalEl.textContent = String(allItems.length);
    statNewEl.textContent = String(allItems.filter((x) => x.status === 'new').length);
    statPlannedEl.textContent = String(allItems.filter((x) => x.status === 'planned').length);
    statDoneEl.textContent = String(allItems.filter((x) => x.status === 'done').length);
}

function renderList() {
    const cat = catFilterEl.value;
    const q = searchInputEl.value.trim().toLowerCase();

    const filtered = allItems.filter((item) => {
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (cat !== 'all' && item.category !== cat) return false;
        if (q) {
            const hay = `${item.name || ''} ${item.message || ''} ${item.adminNote || ''} ${item.category || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    emptyEl.hidden = filtered.length !== 0;

    listEl.innerHTML = filtered.map((item) => {
        const sender = escapeHtml(item.name || 'Anonymous');
        const catLabel = escapeHtml(CATEGORY_LABELS[item.category] || 'Other');
        const noteVal = escapeHtml(item.adminNote || '');
        const msg = escapeHtml(item.message || '');
        const dateStr = escapeHtml(formatDate(item.createdAt));
        const showPromote = item.category === 'quote' && item.status !== 'done';

        return `
            <article class="adm-item" data-id="${escapeHtml(item.id)}">
                <div class="adm-item-head">
                    <div class="adm-item-meta">
                        <span class="adm-cat-badge" data-cat="${escapeHtml(item.category)}">${catLabel}</span>
                        <span class="adm-sender">${sender}</span>
                        <span>·</span>
                        <span>${dateStr}</span>
                    </div>
                </div>
                <p class="adm-message">${msg}</p>
                <div class="adm-item-controls">
                    <select class="adm-status-select" aria-label="Status">
                        <option value="new" ${item.status === 'new' ? 'selected' : ''}>New</option>
                        <option value="reviewed" ${item.status === 'reviewed' ? 'selected' : ''}>Reviewed</option>
                        <option value="planned" ${item.status === 'planned' ? 'selected' : ''}>Planned</option>
                        <option value="done" ${item.status === 'done' ? 'selected' : ''}>Done</option>
                    </select>
                    <input type="text" class="adm-note-input" maxlength="400" value="${noteVal}" placeholder="Private admin note...">
                    ${showPromote ? `<button type="button" class="mw-btn mw-btn-secondary adm-promote-btn">Add to Quotes</button>` : ''}
                    <button type="button" class="mw-btn mw-btn-secondary adm-save-btn">Save</button>
                    <button type="button" class="adm-del-btn" aria-label="Delete suggestion" title="Delete suggestion">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </article>
        `;
    }).join('');

    listEl.querySelectorAll('.adm-item').forEach((card) => {
        const id = card.dataset.id;
        const item = allItems.find((x) => x.id === id);
        const statusSel = card.querySelector('.adm-status-select');
        const noteInput = card.querySelector('.adm-note-input');
        const saveBtn = card.querySelector('.adm-save-btn');
        const delBtn = card.querySelector('.adm-del-btn');
        const promoteBtn = card.querySelector('.adm-promote-btn');

        if (promoteBtn && item) {
            promoteBtn.addEventListener('click', () => {
                const parsed = parseQuoteSuggestion(item.message, item.name);
                qTextInput.value = parsed.text;
                qAuthorInput.value = parsed.author;
                qCatInput.value = 'COMMUNITY';
                pendingSuggestionId = item.id;
                qSourceTagEl.hidden = false;
                qErrorEl.hidden = true;
                window.playChime?.('tick');
                switchSection('quotes');
                qTextInput.focus();
            });
        }

        saveBtn.addEventListener('click', async () => {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving...';
            try {
                await updateSuggestion(id, {
                    status: statusSel.value,
                    adminNote: noteInput.value
                });
                const idx = allItems.findIndex((x) => x.id === id);
                if (idx >= 0) {
                    allItems[idx].status = statusSel.value;
                    allItems[idx].adminNote = noteInput.value.trim();
                }
                updateStats();
                window.playChime?.('success');
                window.showToast?.('Suggestion updated', 'check');
            } catch (err) {
                window.playChime?.('error');
                window.showToast?.('Could not update suggestion', 'alert-circle');
            } finally {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save';
            }
        });

        delBtn.addEventListener('click', async () => {
            const ok = window.showConfirmModal
                ? await window.showConfirmModal({
                    title: 'Delete suggestion?',
                    message: 'This action cannot be undone.',
                    confirmText: 'Delete',
                    danger: true
                })
                : false;
            if (!ok) return;

            try {
                await deleteSuggestionById(id);
                allItems = allItems.filter((x) => x.id !== id);
                updateStats();
                renderList();
                window.playChime?.('reset');
                window.showToast?.('Suggestion deleted', 'trash-2');
            } catch (err) {
                window.playChime?.('error');
                window.showToast?.('Could not delete suggestion', 'alert-circle');
            }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}

// ==========================================
// QUOTES MANAGER SECTION
// ==========================================
function renderQuotes() {
    const activeCount = allQuotes.filter((q) => q.active).length;
    qCountEl.textContent = `${activeCount} active / ${allQuotes.length} custom quote${allQuotes.length === 1 ? '' : 's'} (merged with 15 built-in quotes)`;
    quotesEmptyEl.hidden = allQuotes.length !== 0;

    quotesListEl.innerHTML = allQuotes.map((q) => `
        <article class="adm-item ${q.active ? '' : 'is-hidden-item'}" data-qid="${escapeHtml(q.id)}">
            <div class="adm-item-head">
                <div class="adm-item-meta">
                    <span class="adm-cat-badge" data-cat="quote">${escapeHtml(q.category || 'INSPIRE')}</span>
                    <span class="adm-sender">${escapeHtml(q.author || 'Anonymous')}</span>
                    <span>·</span>
                    <span>${q.active ? 'Live' : 'Hidden'}</span>
                </div>
                <div class="adm-header-right">
                    <label class="adm-switch" title="Show in Daily Quote widget">
                        <input type="checkbox" class="adm-q-toggle" ${q.active ? 'checked' : ''} aria-label="Toggle quote visibility">
                        <span></span>
                    </label>
                    <button type="button" class="adm-del-btn adm-q-del" aria-label="Delete quote" title="Delete quote">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
            <p class="adm-message">“${escapeHtml(q.text)}”</p>
        </article>
    `).join('');

    quotesListEl.querySelectorAll('.adm-item').forEach((card) => {
        const id = card.dataset.qid;
        const item = allQuotes.find((x) => x.id === id);
        if (!item) return;

        const toggleEl = card.querySelector('.adm-q-toggle');
        const delBtn = card.querySelector('.adm-q-del');

        toggleEl.addEventListener('change', async () => {
            toggleEl.disabled = true;
            const nextActive = toggleEl.checked;
            try {
                await updateQuote(id, {
                    text: item.text,
                    author: item.author,
                    category: item.category,
                    active: nextActive
                });
                item.active = nextActive;
                renderQuotes();
                window.playChime?.('toggle');
                window.showToast?.(nextActive ? 'Quote is now live' : 'Quote hidden', 'check');
            } catch (err) {
                toggleEl.checked = !nextActive;
                window.playChime?.('error');
                window.showToast?.('Could not update quote', 'alert-circle');
            } finally {
                toggleEl.disabled = false;
            }
        });

        delBtn.addEventListener('click', async () => {
            const ok = window.showConfirmModal
                ? await window.showConfirmModal({
                    title: 'Delete quote?',
                    message: 'This quote will be removed from Daily Quote permanently.',
                    confirmText: 'Delete',
                    danger: true
                })
                : false;
            if (!ok) return;

            try {
                await deleteQuoteById(id);
                allQuotes = allQuotes.filter((x) => x.id !== id);
                renderQuotes();
                window.playChime?.('reset');
                window.showToast?.('Quote deleted', 'trash-2');
            } catch (err) {
                window.playChime?.('error');
                window.showToast?.('Could not delete quote', 'alert-circle');
            }
        });
    });

    if (window.lucide) window.lucide.createIcons();
}

quoteFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = qTextInput.value.trim();
    const author = qAuthorInput.value.trim() || 'Anonymous';
    const category = (qCatInput.value.trim() || 'INSPIRE').toUpperCase();

    if (text.length < 3) {
        qErrorEl.textContent = 'Please write at least 3 characters.';
        qErrorEl.hidden = false;
        window.playChime?.('error');
        return;
    }

    qErrorEl.hidden = true;
    qSubmitBtn.disabled = true;
    try {
        const newId = await createQuote({ text, author, category, active: true });
        allQuotes.unshift({ id: newId, text, author, category, active: true });
        // Mark originating suggestion as done automatically
        if (pendingSuggestionId) {
            const sId = pendingSuggestionId;
            pendingSuggestionId = null;
            qSourceTagEl.hidden = true;
            try {
                await updateSuggestion(sId, { status: 'done', adminNote: 'Published to Daily Quote' });
                const sIdx = allItems.findIndex((x) => x.id === sId);
                if (sIdx >= 0) {
                    allItems[sIdx].status = 'done';
                    allItems[sIdx].adminNote = 'Published to Daily Quote';
                }
                updateStats();
                renderList();
            } catch (_) {}
        }
        quoteFormEl.reset();
        qCatInput.value = 'INSPIRE';
        renderQuotes();
        window.playChime?.('success');
        window.showToast?.('Quote published to Daily Quote!', 'check');
    } catch (err) {
        qErrorEl.textContent = err?.message || 'Could not publish quote.';
        qErrorEl.hidden = false;
        window.playChime?.('error');
    } finally {
        qSubmitBtn.disabled = false;
    }
});

// ==========================================
// WIDGET VISIBILITY SECTION
// ==========================================
function renderWidgetsManager() {
    const catalog = Array.isArray(window.widgets)
        ? window.widgets
        : (typeof widgets !== 'undefined' && Array.isArray(widgets) ? widgets : []);
    const q = wSearchEl.value.trim().toLowerCase();
    const disabledCount = catalog.filter((w) => disabledSlugs.has(getWidgetSlug(w))).length;
    wCountEl.textContent = disabledCount === 0
        ? `All ${catalog.length} widgets are active`
        : `${catalog.length - disabledCount} active · ${disabledCount} disabled`;

    const filtered = catalog.filter((w) => {
        if (!q) return true;
        return `${w.title} ${w.label} ${w.category} ${w.description}`.toLowerCase().includes(q);
    });

    widgetsGridEl.innerHTML = filtered.map((w) => {
        const slug = getWidgetSlug(w);
        const isDisabled = disabledSlugs.has(slug);
        return `
            <div class="adm-w-card ${isDisabled ? 'is-disabled' : ''}" data-slug="${escapeHtml(slug)}">
                <div class="adm-w-info">
                    <div class="adm-w-title">
                        <span>${escapeHtml(w.title)}</span>
                        <span class="adm-cat-badge">${escapeHtml(w.label)}</span>
                    </div>
                    <span class="adm-w-sub">${isDisabled ? 'Hidden from catalog' : 'Visible in catalog'} · /${escapeHtml(slug)}/</span>
                </div>
                <label class="adm-switch" title="${isDisabled ? 'Enable widget' : 'Disable widget'}">
                    <input type="checkbox" ${isDisabled ? '' : 'checked'} aria-label="Toggle ${escapeHtml(w.title)}">
                    <span></span>
                </label>
            </div>
        `;
    }).join('');

    widgetsGridEl.querySelectorAll('.adm-w-card').forEach((card) => {
        const slug = card.dataset.slug;
        const input = card.querySelector('input[type="checkbox"]');
        input.addEventListener('change', async () => {
            input.disabled = true;
            const prev = new Set(disabledSlugs);
            if (input.checked) {
                disabledSlugs.delete(slug);
            } else {
                disabledSlugs.add(slug);
            }
            try {
                const saved = await saveDisabledWidgets(Array.from(disabledSlugs));
                disabledSlugs = new Set(saved);
                try {
                    sessionStorage.setItem('madwidgets-disabled-v1', JSON.stringify(saved));
                } catch (_) {}
                renderWidgetsManager();
                window.playChime?.('toggle');
                window.showToast?.(input.checked ? 'Widget enabled' : 'Widget disabled', 'check');
            } catch (err) {
                disabledSlugs = prev;
                input.checked = !prev.has(slug);
                window.playChime?.('error');
                window.showToast?.('Could not update widget visibility', 'alert-circle');
            } finally {
                input.disabled = false;
            }
        });
    });
}

async function loadData() {
    refreshBtn.disabled = true;
    try {
        const [sug, qts, dis] = await Promise.all([
            fetchSuggestions(100),
            fetchAllQuotes(150),
            getDisabledWidgets()
        ]);
        allItems = sug || [];
        allQuotes = qts || [];
        disabledSlugs = new Set(dis || []);
        updateStats();
        renderList();
        renderQuotes();
        renderWidgetsManager();
    } catch (err) {
        window.showToast?.('Failed to load admin data', 'alert-circle');
    } finally {
        refreshBtn.disabled = false;
    }
}

function formatAuthError(err) {
    const code = err?.code || '';
    const host = window.location.hostname || 'this domain';
    switch (code) {
        case 'auth/popup-closed-by-user':
            return 'Sign-in popup was closed before completing login.';
        case 'auth/cancelled-popup-request':
            return 'Another sign-in popup was already open. Please try again.';
        case 'auth/popup-blocked':
            return 'Popup was blocked by your browser. Allow popups for this site or open this page in a new tab.';
        case 'auth/unauthorized-domain':
            return `Domain "${host}" is not authorized in Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
        case 'auth/operation-not-allowed':
            return 'Google Sign-In is disabled in Firebase Authentication settings.';
        case 'auth/network-request-failed':
            return 'Network error while reaching Google Sign-In. Check your connection and try again.';
        case 'auth/web-storage-unsupported':
            return 'Browser storage is blocked. Try opening this page in a regular tab instead of an embedded frame.';
        default:
            return code
                ? `Unable to sign in (${code}). Please try again.`
                : `Unable to sign in right now (${err?.message || 'unknown error'}).`;
    }
}

let isSigningIn = false;

async function handleSignIn() {
    if (isSigningIn) return;
    isSigningIn = true;
    authErrorEl.hidden = true;
    googleBtn.disabled = true;
    switchBtn.disabled = true;
    try {
        await signInAdmin();
    } catch (err) {
        console.error('Admin sign-in error:', err);
        window.playChime?.('error');
        authErrorEl.textContent = formatAuthError(err);
        authErrorEl.hidden = false;
        showView('signin');
    } finally {
        isSigningIn = false;
        googleBtn.disabled = false;
        switchBtn.disabled = false;
    }
}

googleBtn.addEventListener('click', handleSignIn);
switchBtn.addEventListener('click', handleSignIn);
signoutBtn.addEventListener('click', () => signOutAdmin().catch(() => {}));
refreshBtn.addEventListener('click', loadData);

mainTabsEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
        window.playChime?.('tick');
        switchSection(btn.dataset.section);
    });
});

statusTabsEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
        statusTabsEl.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        statusFilter = btn.dataset.status;
        renderList();
    });
});
catFilterEl.addEventListener('change', renderList);
searchInputEl.addEventListener('input', renderList);
wSearchEl.addEventListener('input', renderWidgetsManager);

// Auth state gate
observeAuth(async (user) => {
    if (!user) {
        allItems = [];
        allQuotes = [];
        disabledSlugs = new Set();
        showView('signin');
        return;
    }
    if (!isVerifiedAdmin(user)) {
        deniedMsgEl.textContent = `Signed in as ${user.email || 'unknown account'}, which is not authorized to view this console.`;
        showView('denied');
        return;
    }
    accountLabelEl.textContent = `Signed in as ${ADMIN_EMAIL}`;
    showView('dashboard');
    switchSection(activeSection);
    await loadData();
}).catch(() => {
    authErrorEl.textContent = 'Firebase is not ready yet. Please reload the page.';
    authErrorEl.hidden = false;
    showView('signin');
});
