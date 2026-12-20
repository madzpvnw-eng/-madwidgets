# Suggestion Box Security Specification

## Data Invariants
1. Anyone (including anonymous Notion visitors) may submit a new suggestion document to `/suggestions/{suggestionId}` without signing in.
2. Only the verified bootstrapped admin (`madzpvnw@gmail.com` with `email_verified == true`) may `get`, `list`, `update`, or `delete` suggestions.
3. On `create`, `status` must strictly equal `"new"`, `createdAt` must equal `request.time`, `adminNote` and `updatedAt` are forbidden, and no shadow fields are allowed.
4. On `update` (admin only), only `status`, `adminNote`, and `updatedAt` may change; `createdAt`, `message`, `category`, and `name` remain immutable; `updatedAt` must equal `request.time`.
5. All document IDs must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.

## Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated list**: `list /suggestions` without auth -> DENIED.
2. **Non-admin authenticated read**: `get /suggestions/abc123` as `visitor@example.com` (verified) -> DENIED.
3. **Spoofed unverified admin email**: `list /suggestions` as `madzpvnw@gmail.com` with `email_verified: false` -> DENIED.
4. **Shadow field on create**: `{ category: "bug", message: "Broken button", status: "new", createdAt: serverTimestamp(), isAdmin: true }` -> DENIED.
5. **Admin note injection on create**: `{ category: "bug", message: "Broken button", status: "new", createdAt: serverTimestamp(), adminNote: "approved" }` -> DENIED.
6. **Status shortcutting on create**: `{ category: "widget-idea", message: "Add timer", status: "done", createdAt: serverTimestamp() }` -> DENIED.
7. **Forged client timestamp on create**: `{ category: "design", message: "Nice look", status: "new", createdAt: "2020-01-01T00:00:00Z" }` -> DENIED.
8. **Invalid category enum**: `{ category: "spam", message: "Buy crypto now", status: "new", createdAt: serverTimestamp() }` -> DENIED.
9. **Oversized message (>1000 chars)**: `{ category: "other", message: "a".repeat(1001), status: "new", createdAt: serverTimestamp() }` -> DENIED.
10. **Too-short message (<5 chars)**: `{ category: "other", message: "hi", status: "new", createdAt: serverTimestamp() }` -> DENIED.
11. **Oversized / invalid document ID**: `create /suggestions/bad$id!...` -> DENIED.
12. **Admin mutating immutable message field**: `update /suggestions/abc123` with `{ message: "tampered", status: "reviewed", updatedAt: serverTimestamp() }` -> DENIED.
