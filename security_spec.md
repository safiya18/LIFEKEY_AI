# LIFEKEY AI Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every personal record (`users/{userId}`, `healthEntries`, `habits`, `aiInsights`, `emergencyProfile`) can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `ownerId == request.auth.uid`.
2. **Immutable Ownership & Timestamps**: `uid`/`ownerId` and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must match `request.time`.
3. **Bounded Payloads & Strict Schemas**: Every string, number, and array field is explicitly bounded and type-checked. Shadow fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
4. **Revocable Tokenized Emergency Access**: `emergencyPasses/{shareToken}` forbids `list` queries completely (`allow list: if false`) to prevent token enumeration, and only permits `get` when `resource.data.isActive == true`. Only the owner can create, update, or delete their pass.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Cross-user read on `/users/otherUser/healthEntries/2026-11-20` -> `PERMISSION_DENIED`
2. Cross-user write with spoofed `ownerId` -> `PERMISSION_DENIED`
3. Unverified email write (`email_verified: false`) -> `PERMISSION_DENIED`
4. Shadow field injection (`isAdmin: true` or `extraField: 1`) on `users/{userId}` -> `PERMISSION_DENIED`
5. Oversized `entryId` (> 128 chars) or invalid characters (`../hack`) -> `PERMISSION_DENIED`
6. Forged client timestamp (`createdAt` != `request.time`) -> `PERMISSION_DENIED`
7. Mutating `ownerId` during `updateDoc` -> `PERMISSION_DENIED`
8. Unbounded array (> 366 dates in `completedDates` or > 25 allergies) -> `PERMISSION_DENIED`
9. Negative or out-of-range biometrics (`sleepHours: 99`, `heartRateBpm: -5`) -> `PERMISSION_DENIED`
10. Listing `/emergencyPasses` collection (`getDocs(collection(db, 'emergencyPasses'))`) -> `PERMISSION_DENIED`
11. Reading a revoked emergency pass (`isActive: false`) by non-owner -> `PERMISSION_DENIED`
12. Deleting another user's `/emergencyPasses/{shareToken}` -> `PERMISSION_DENIED`
