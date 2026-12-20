import {
    ADMIN_EMAIL,
    isVerifiedAdmin,
    observeAuth,
    signInAdmin,
    signOutAdmin,
    fetchSuggestions,
    updateSuggestion,
    deleteSuggestionById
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

const statTotalEl = document.getElementById('stat-total');
const statNewEl = document.getElementById('stat-new');
const statPlannedEl = document.getElementById('stat-planned');
const statDoneEl = document.getElementById('stat-done');

const statusTabsEl = document.getElementById('adm-status-tabs');
const catFilterEl = document.getElementById('adm-cat-filter');
const searchInputEl = document.getElementById('adm-search-input');
const listEl = document.getElementById('adm-list');
const emptyEl = document.getElementById('adm-empty');

const CATEGORY_LABELS = {
    'widget-idea': 'Widget Idea',
    'bug': 'Bug Report',
    'design': 'Design',
    'other': 'Other'
};

let allItems = [];
let statusFilter = 'all';

function showView(name) {
    loadingEl.hidden = name !== 'loading';
    signinEl.hidden = name !== 'signin';
    deniedEl.hidden = name !== 'denied';
    dashboardEl.hidden = name !== 'dashboard';
    signoutBtn.hidden = name === 'loading' || name === 'signin';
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
        const statusSel = card.querySelector('.adm-status-select');
        const noteInput = card.querySelector('.adm-note-input');
        const saveBtn = card.querySelector('.adm-save-btn');
        const delBtn = card.querySelector('.adm-del-btn');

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

async function loadData() {
    refreshBtn.disabled = true;
    try {
        allItems = await fetchSuggestions(100);
        updateStats();
        renderList();
    } catch (err) {
        window.showToast?.('Failed to load suggestions', 'alert-circle');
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

// Auth state gate
observeAuth(async (user) => {
    if (!user) {
        allItems = [];
        showView('signin');
        return;
    }
    if (!isVerifiedAdmin(user)) {
        deniedMsgEl.textContent = `Signed in as ${user.email || 'unknown account'}, which is not authorized to view this inbox.`;
        showView('denied');
        return;
    }
    accountLabelEl.textContent = `Signed in as ${ADMIN_EMAIL}`;
    showView('dashboard');
    await loadData();
}).catch(() => {
    authErrorEl.textContent = 'Firebase is not ready yet. Please reload the page.';
    authErrorEl.hidden = false;
    showView('signin');
});
