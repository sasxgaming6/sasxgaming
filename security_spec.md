# Sasx Gaming Firestore Security Specification

## 1. Data Invariants
1. **Console Integrity**: Only verified Sasx Gaming admins (`sasxgaming6@gmail.com` or `/admins/{uid}`) may create, update, or delete `/consoles/{consoleId}` records. Public visitors may read console pricing and live availability without authentication because `/consoles` holds zero PII.
2. **PII Isolation**: `/bookings/{bookingId}` stores player names, phone numbers, and emails. `get` and `list` are strictly scoped to `resource.data.userId == request.auth.uid || isAdmin()`.
3. **Zero-PII Availability Locking**: `/slot_locks/{lockId}` stores only `consoleId`, `date`, `hour`, `bookingId`, and `createdAt` (no user UID or PII). Public visitors can query `/slot_locks` to check free vs. booked hours.
4. **Atomic Booking + Lock Creation**: Creating a booking in `/bookings/{bookingId}` requires `exists(/consoles/{consoleId})` and `existsAfter(/slot_locks/{lockId})` for every booked hour (`1..3`), while creating a slot lock requires `existsAfter(/bookings/{bookingId})` and deterministic ID `${consoleId}_${date}_${hour}`.
5. **Verified Identity & Anti-Shadow-Fields**: All user writes require `request.auth != null && request.auth.token.email_verified == true`, strict `keys().hasAll(...) && keys().hasOnly(...)`, type/range checks, and `request.time` server timestamps.
6. **Terminal State Protection**: Once a booking reaches `cancelled` or `completed`, non-admin updates are rejected. Users can only transition their own `confirmed` booking to `cancelled` via `affectedKeys().hasOnly(['status', 'updatedAt'])`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Booking Create**: `POST /bookings/b1` with `auth == null`.
2. **Unverified Email Booking Create**: `POST /bookings/b1` with `email_verified: false`.
3. **UID Spoofing**: `POST /bookings/b1` where `userId != request.auth.uid`.
4. **Shadow Field Injection**: `POST /bookings/b1` adding `{ isPaidOverride: true }`.
5. **Client Timestamp Forgery**: `POST /bookings/b1` with `createdAt` different from `request.time`.
6. **Orphan Booking Without Slot Lock**: `POST /bookings/b1` without batch-creating matching `/slot_locks/{lockId}`.
7. **Orphan Slot Lock Without Booking**: `POST /slot_locks/ps5-station-1_2026-12-03_18` alone.
8. **ID Poisoning**: `POST /bookings/<200-char invalid id with spaces>` failing `isValidId()`.
9. **Public PII Scraping**: `LIST /bookings` by signed-in user without `where('userId', '==', uid)`.
10. **Non-Owner Booking Read/Cancel**: `GET` or `UPDATE /bookings/otherUserBooking`.
11. **Non-Admin Console Price Tampering**: `UPDATE /consoles/ps5-station-1` setting `hourlyRateSolo: 1` as non-admin.
12. **Terminal State Resurrection**: `UPDATE /bookings/cancelledBooking` changing `status` back to `'confirmed'`.
