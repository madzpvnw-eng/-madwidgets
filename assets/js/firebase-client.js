import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
    getAuth,
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithPopup,
    signOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
    getFirestore,
    collection,
    doc,
    addDoc,
    setDoc,
    getDoc,
    getDocs,
    getDocFromServer,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

export const ADMIN_EMAIL = 'madzpvnw@gmail.com';
export const ALLOWED_CATEGORIES = ['widget-idea', 'quote', 'bug', 'design', 'other'];
export const ALLOWED_STATUSES = ['new', 'reviewed', 'planned', 'done'];

export const OperationType = Object.freeze({
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write'
});

let cached = null;

async function ensureInit() {
    if (cached) return cached;
    const configUrl = new URL('../../firebase-applet-config.json', import.meta.url);
    const res = await fetch(configUrl, { cache: 'no-store' });
    if (!res.ok) {
        throw new Error('Unable to load Firebase configuration.');
    }
    const cfg = await res.json();
    const app = getApps().length ? getApp() : initializeApp(cfg);
    // CRITICAL: Explicitly pass firestoreDatabaseId from firebase-applet-config.json
    const db = getFirestore(app, cfg.firestoreDatabaseId);
    const auth = getAuth(app);
    const googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    cached = { app, db, auth, googleProvider, cfg };

    if (typeof window !== 'undefined') {
        testConnection(db);
    }
    return cached;
}

async function testConnection(db) {
    try {
        await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
            console.error('Please check your Firebase configuration.');
        }
    }
}

export function handleFirestoreError(error, operationType, path, authInstance) {
    const user = authInstance?.currentUser || cached?.auth?.currentUser || null;
    const errInfo = {
        error: error instanceof Error ? error.message : String(error),
        authInfo: {
            userId: user?.uid ?? null,
            email: user?.email ?? null,
            emailVerified: user?.emailVerified ?? null,
            isAnonymous: user?.isAnonymous ?? null,
            tenantId: user?.tenantId ?? null,
            providerInfo: user?.providerData?.map((provider) => ({
                providerId: provider.providerId,
                email: provider.email
            })) || []
        },
        operationType,
        path
    };
    console.error('Firestore Error: ', JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
}

export function isVerifiedAdmin(user) {
    return Boolean(
        user
        && user.email === ADMIN_EMAIL
        && user.emailVerified === true
    );
}

export async function observeAuth(callback) {
    const { auth } = await ensureInit();
    return onAuthStateChanged(auth, (user) => callback(user));
}

export function signInAdmin() {
    // Preserve synchronous user gesture whenever Firebase is already initialized
    if (cached) {
        return signInWithPopup(cached.auth, cached.googleProvider);
    }
    return ensureInit().then(({ auth, googleProvider }) => signInWithPopup(auth, googleProvider));
}

export async function signOutAdmin() {
    const { auth } = await ensureInit();
    return signOut(auth);
}

// ==========================================
// SUGGESTIONS
// ==========================================
export async function submitSuggestion({ name = '', category = 'widget-idea', message = '' }) {
    const { db, auth } = await ensureInit();

    const cleanCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'other';
    const cleanMessage = String(message || '').trim().slice(0, 1000);
    if (cleanMessage.length < 5) {
        throw new Error('Please write at least 5 characters.');
    }

    const payload = {
        category: cleanCategory,
        message: cleanMessage,
        status: 'new',
        createdAt: serverTimestamp()
    };

    const cleanName = String(name || '').trim().slice(0, 60);
    if (cleanName.length > 0) {
        payload.name = cleanName;
    }

    const path = 'suggestions';
    try {
        const ref = await addDoc(collection(db, path), payload);
        return ref.id;
    } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path, auth);
    }
}

export async function fetchSuggestions(maxItems = 100) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const path = 'suggestions';
    try {
        const q = query(
            collection(db, path),
            orderBy('createdAt', 'desc'),
            limit(Math.min(200, Math.max(1, maxItems)))
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path, auth);
    }
}

export async function updateSuggestion(id, { status, adminNote }) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const safeStatus = ALLOWED_STATUSES.includes(status) ? status : 'new';
    const safeNote = String(adminNote || '').trim().slice(0, 400);
    const path = `suggestions/${id}`;
    try {
        await updateDoc(doc(db, 'suggestions', id), {
            status: safeStatus,
            adminNote: safeNote,
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path, auth);
    }
}

export async function deleteSuggestionById(id) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const path = `suggestions/${id}`;
    try {
        await deleteDoc(doc(db, 'suggestions', id));
    } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path, auth);
    }
}

// ==========================================
// CURATED QUOTES (Public read active / Admin CRUD)
// ==========================================
export async function fetchActiveQuotes(maxItems = 100) {
    const { db, auth } = await ensureInit();
    const path = 'quotes';
    try {
        const q = query(
            collection(db, path),
            where('active', '==', true),
            limit(Math.min(150, Math.max(1, maxItems)))
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (error) {
        console.warn('Could not load custom quotes:', error?.message || error);
        return [];
    }
}

export async function fetchAllQuotes(maxItems = 150) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const path = 'quotes';
    try {
        const q = query(
            collection(db, path),
            orderBy('createdAt', 'desc'),
            limit(Math.min(200, Math.max(1, maxItems)))
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (error) {
        handleFirestoreError(error, OperationType.LIST, path, auth);
    }
}

export async function createQuote({ text = '', author = 'Anonymous', category = 'INSPIRE', active = true }) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const cleanText = String(text || '').replace(/^[“”"']+|[“”"']+$/g, '').trim().slice(0, 280);
    if (cleanText.length < 3) {
        throw new Error('Quote text must be at least 3 characters.');
    }
    const cleanAuthor = String(author || 'Anonymous').trim().slice(0, 80) || 'Anonymous';
    const cleanCategory = String(category || 'INSPIRE').trim().toUpperCase().slice(0, 30) || 'INSPIRE';

    const path = 'quotes';
    try {
        const ref = await addDoc(collection(db, path), {
            text: cleanText,
            author: cleanAuthor,
            category: cleanCategory,
            active: Boolean(active),
            createdAt: serverTimestamp()
        });
        return ref.id;
    } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path, auth);
    }
}

export async function updateQuote(id, { text, author, category, active }) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const cleanText = String(text || '').replace(/^[“”"']+|[“”"']+$/g, '').trim().slice(0, 280);
    if (cleanText.length < 3) {
        throw new Error('Quote text must be at least 3 characters.');
    }
    const cleanAuthor = String(author || 'Anonymous').trim().slice(0, 80) || 'Anonymous';
    const cleanCategory = String(category || 'INSPIRE').trim().toUpperCase().slice(0, 30) || 'INSPIRE';

    const path = `quotes/${id}`;
    try {
        await updateDoc(doc(db, 'quotes', id), {
            text: cleanText,
            author: cleanAuthor,
            category: cleanCategory,
            active: Boolean(active),
            updatedAt: serverTimestamp()
        });
    } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path, auth);
    }
}

export async function deleteQuoteById(id) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const path = `quotes/${id}`;
    try {
        await deleteDoc(doc(db, 'quotes', id));
    } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path, auth);
    }
}

// ==========================================
// WIDGET VISIBILITY CONFIG (Single doc: siteConfig/widgets)
// ==========================================
export async function getDisabledWidgets() {
    const { db } = await ensureInit();
    try {
        const snap = await getDoc(doc(db, 'siteConfig', 'widgets'));
        if (!snap.exists()) return [];
        const data = snap.data();
        if (!Array.isArray(data?.disabledSlugs)) return [];
        return data.disabledSlugs.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 60);
    } catch (error) {
        console.warn('Could not load widget visibility config:', error?.message || error);
        return [];
    }
}

export async function saveDisabledWidgets(disabledSlugs = []) {
    const { db, auth } = await ensureInit();
    if (!isVerifiedAdmin(auth.currentUser)) {
        throw new Error('Admin access required.');
    }
    const cleanList = Array.from(
        new Set(
            disabledSlugs
                .map((s) => String(s || '').trim())
                .filter((s) => s.length > 0 && s.length <= 64)
        )
    ).slice(0, 60);

    const path = 'siteConfig/widgets';
    try {
        await setDoc(doc(db, 'siteConfig', 'widgets'), {
            disabledSlugs: cleanList,
            updatedAt: serverTimestamp()
        });
        return cleanList;
    } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path, auth);
    }
}
