# Security Spec: Pinoy Food Guard

## Data Invariants
1. A `ScanHistoryItem` must be linked to the `request.auth.uid`.
2. `UserStats` can only be read or written by the owner (uid matches document id).
3. `Badges` can only be earned (created) by the user, and are immutable thereafter.
4. XP and Levels in `UserStats` must be numbers.

## The "Dirty Dozen" Payloads (Denial Tests)
1. **Identity Spoofing**: Attempt to create a scan with a `userId` different from `request.auth.uid`.
2. **Access Escalation**: Attempt to read another user's `UserStats` document.
3. **Ghost Field**: Attempt to add an `isAdmin: true` field to a `UserStats` record.
4. **Invalid Type**: Attempt to set `healthScore` to a string.
5. **ID Poisoning**: Attempt to use a 2MB string as a `scanId`.
6. **Immutable Breach**: Attempt to change the `userId` of an existing scan record.
7. **Negative Stats**: Attempt to set `xp` to -500.
8. **Orphaned Stats**: Attempt to update stats for a non-existent user.
9. **Timestamp Fraud**: Attempt to set a `timestamp` in the future (client-side timestamp).
10. **State Skipping**: Attempt to unlock a badge without having the required total scans (though rules can't fully check logic, we can restrict key updates).
11. **PII Leak**: Attempt to list all users' stats without a filter.
12. **Mass Update**: Attempt to update multiple users' stats in a single batch without ownership.

## Test Runner
Verified against `firestore.rules`.
