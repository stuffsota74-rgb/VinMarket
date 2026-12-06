# Security Specification — VinMarket Firestore

## 1. Data Invariants
1. **Identity Integrity**: Every document in `/products/{productId}` MUST have `sellerId == request.auth.uid` on creation, and `request.auth.token.email_verified == true`.
2. **Immutability**: `sellerId`, `createdAt`, `views`, `isFeatured`, `sellerVerified`, `sellerRating`, and `sellerRatingCount` MUST NOT be altered by any client update.
3. **Temporal Integrity**: `createdAt` (on create) and `updatedAt` (on create and update) MUST equal `request.time` (server timestamp).
4. **Strict Keys & Types**: Every document MUST match the `Product` blueprint (`hasAll` + `hasOnly`) with enforced string lengths, numeric ranges, enums, and a validated `imageUrl` field (base64 JPEG/PNG/WebP/GIF data URL or HTTPS URL bounded to `<= 720,000` chars so the document stays below Firestore's 1 MB limit).
5. **Query & Read Enforcement**:
   - `get` and `list` on `/products/{productId}` ONLY return documents where `status == 'available'` OR `sellerId == request.auth.uid`.
   - Unlisted (`paused`, `sold`) items cannot be read or listed by other users.
   - No PII (`email`, `phone`, `address`) is stored in `/products`.
6. **Owner-Only Mutations**: Only the authenticated student matching `existing().sellerId == request.auth.uid` can update or delete their listing, and `sold` listings are locked against non-delete edits.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: Anonymous caller attempts to `create` a product -> `PERMISSION_DENIED`.
2. **Unverified Email Create**: Caller with `email_verified: false` attempts to `create` -> `PERMISSION_DENIED`.
3. **Seller UID Spoofing**: Student A (`uid_A`) creates a product with `sellerId: "uid_B"` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection (Shadow Write)**: Student A creates/updates a product with extra key `adminApproved: true` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: Student A sends a backdated `createdAt` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Create**: Student A creates a listing with `status: "sold"` or `isFeatured: true` or `views: 999` -> `PERMISSION_DENIED`.
7. **Oversized Description / Resource Exhaustion**: Student A submits `description` > 2000 chars or `productId` > 128 chars or `imageUrl` > 720,000 chars -> `PERMISSION_DENIED`.
8. **XSS / Malicious Image URL**: Student A submits `imageUrl: "javascript:alert(1)"` or `imageUrl: "data:image/svg+xml;base64,..."` or missing `imageUrl` -> `PERMISSION_DENIED`.
9. **Cross-Student Update**: Student B (`uid_B`) attempts to edit Student A's listing -> `PERMISSION_DENIED`.
10. **Cross-Student Delete**: Student B (`uid_B`) attempts to delete Student A's listing -> `PERMISSION_DENIED`.
11. **Seller Reassignment on Update**: Student A attempts to change `sellerId` or `createdAt` during an edit -> `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Caller runs unfiltered query on `products` without `status == 'available'` or `sellerId == uid` -> `PERMISSION_DENIED`.
