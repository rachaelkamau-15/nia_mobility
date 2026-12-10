# Nia Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default-Deny Catch-All**: All unmatched paths under `/databases/{database}/documents/{document=**}` deny reads and writes.
2. **Owner-Only Identity & Verified Email**: Every authenticated read/write requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Immutable Role Post-Onboarding**: Once `onboardingComplete == true` on `/users/{userId}`, `role` cannot be escalated or switched via client writes (`incoming().role == existing().role`).
4. **PII Isolation & Cross-User Boundary**: User emails, phone numbers, and emergency contacts remain isolated in `/users/{userId}/private/info` and `/users/{userId}/trustedContacts/{contactId}` (`isOwner(userId)` only). Caregivers cannot access unrelated users' profiles, rides, trusted contacts, or messages.
5. **Consented Caregiver Access**: Caregiver access to a rider's `mobilityProfiles/{profileId}` and `rides/{rideId}` requires explicit linkage (`approvedCaregiverUids` + consented `caregiverLinks/{inviteCode}`). Revoking a link removes the caregiver UID synchronously.
6. **Verified Driver Dispatch Gate**: Pending incoming `rides/{rideId}` can only be read or accepted by a driver whose `/driverProfiles/{uid}` has `verified == true`, `partnerId == resource.data.partnerId`, all 4 training modules completed, `quizPassed == true`, and required NTSA/PSV/vehicle fields. Accepting a pending ride requires `driverReviewConfirmed == true`.
7. **Participant-Scoped Rides, Messages & Alerts**: `rides/{rideId}` evaluates `resource.data` against `request.auth.uid` (`ownerUid`, `riderUid`, `bookedByUid`, `approvedCaregiverUids`, `assignedDriverUid`, or verified partner driver for `pending_partner`). Subcollections (`messages`, `alerts`) enforce a Master Gate `get()` on parent `rides/{rideId}`.
8. **Public Share-Link Data Minimization & Expiry**: `sharedTrips/{token}` forbids `list` completely (`allow list: if false`), requires high-entropy tokens (`>= 16` chars), exposes only minimized non-medical fields (`displayRiderName`, general `corridorLabel`, `destinationName`, driver first name/plate, `status`), and enforces `revoked == false && request.time < expiresAt`.
9. **Employer Tenant & PII Separation**: `employerOrganizations` and `employeePasses` are restricted to `orgOwnerUid == request.auth.uid` with `role == 'employer'` and never join against unrelated `mobilityProfiles`. Non-PII `/commutePassCodes/{passCode}` allows exact `get` validation without exposing employee PII.
10. **Hospital Patient Consent Boundary**: `hospitalReferrals` are restricted to `hospitalOwnerUid == request.auth.uid` (`role == 'hospital'`), and attaching an existing patient requires a matching active, unexpired `hospitalConsentGrants/{consentCode}`.
11. **Accessible Places Integrity**: `accessiblePlaces` maintains three distinct statuses (`confirmed`, `reported`, `not_confirmed`). Clients cannot promote places to `confirmed`, modify `verifiedBy`/`officialAuditDate`, or overwrite `attributes`/`dropOffPoint` on `confirmed` entries; community reports append immutable subdocuments under `/accessiblePlaces/{placeId}/reports/{reportId}` while preserving official confirmed audit data.
12. **Strict Schemas, Action-Based Updates & Terminal Locking**: Every write enforces `isValid[Entity]`, bounded arrays, `affectedKeys().hasOnly(...)` action branches, immutable ownership/timestamp fields, and `request.time`.

## 2. Adversarial Payloads (All Must Fail with `PERMISSION_DENIED`)
1. **Unauthenticated Profile/Ride Read**: `GET /users/user_abc` or `GET /rides/ride_1` with `auth = null`.
2. **Post-Onboarding Role Escalation**: `UPDATE /users/user_abc` switching `role` from `'rider'` to `'driver'` or `'hospital'` when `existing().onboardingComplete == true`.
3. **Cross-Tenant Profile Read**: `GET /mobilityProfiles/prof_other` by a caregiver not listed in `approvedCaregiverUids`.
4. **Cross-Tenant Trusted Contacts List**: `LIST /users/user_other/trustedContacts` by `user_abc`.
5. **Unapproved Caregiver Self-Approval**: `UPDATE /caregiverLinks/CODE123` setting `status: 'approved'` while authenticated as `caregiverUid` instead of `riderUid`.
6. **Unverified Driver Forging Verified Status**: `CREATE /driverProfiles/drv_1` with `verified: true` while `quizPassed: false` or `completedModuleIds.size() < 4`.
7. **Unverified Driver Accepting Pending Ride**: `UPDATE /rides/ride_pending` setting `assignedDriverUid` while driver profile `verified == false`.
8. **Employer Reading Unrelated Rider Mobility Profile**: `LIST /mobilityProfiles` while authenticated as `employer_1` (`ownerUid != employer_1`).
9. **Hospital Reading Patient Profile Without Consent**: `GET /hospitalConsentGrants` via `LIST` or `GET /mobilityProfiles/prof_other` without owner/caregiver membership.
10. **Public Share Link Enumeration or Expired Token Read**: `LIST /sharedTrips` or `GET /sharedTrips/expired_token` or `CREATE /sharedTrips/NIA-2648`.
11. **Confirmed Place Tampering**: `UPDATE /accessiblePlaces/place_confirmed` attempting to overwrite `attributes`, `verifiedBy`, or `verificationState` from `'not_confirmed'` to `'confirmed'`.
12. **Terminal Ride Mutation / Shadow Field Injection**: `UPDATE /rides/ride_cancelled` altering `status`, or `CREATE` with unknown ghost key `isAdmin: true` or unbounded array `> max`.
