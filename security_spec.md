# Aurelia Estates Security Specification

## Data Invariants
1. **Public Catalog Isolation**: Only `properties` and `testimonials` documents with `status == 'Published'` are publicly readable. Drafts, archived listings, and hidden reviews are strictly admin-only.
2. **PII Protection**: `enquiries`, `leads`, `siteVisits`, and `agents` contain personal contact details (`phone`, `email`, notes). Public visitors may only `create` an enquiry with `status == 'New'` and strict field bounds; all `get`, `list`, `update`, and `delete` operations require verified admin privileges.
3. **Role-Based Access Control (RBAC)**: `isAdmin()` checks either the bootstrapped principal broker verified Google email (`mydeardad2001@gmail.com` with `email_verified == true`) or membership in `/admins/{request.auth.uid}`. Client-supplied role fields cannot grant admin access.
4. **Validation Blueprints & Temporal Integrity**: Every write calls a dedicated `isValid[Entity]()` helper enforcing strict key allowlists (`hasAll` / `hasOnly`), string `.size()` limits, bounded list lengths, ID regex (`^[a-zA-Z0-9_\-]+$`), immutable `createdAt` / `createdBy`, and server timestamps (`request.time`).
5. **Global Brand Configuration**: `/siteSettings/brand` is publicly readable for storefront white-labeling and writable strictly by verified admins.
6. **One-Time Broker Invitations**: `/adminInvites/{inviteEmail}` authorizes a specific verified Google email to self-claim `/admins/{uid}` only while `status == 'Pending'`, enforcing immutable `email`, `invitedBy`, and `createdAt`, matching `accessRole`, and marking the invite `Accepted` atomically.

## Adversarial Test Cases ("Dirty Dozen")
1. Unauthenticated read of `/enquiries` -> DENIED
2. Unauthenticated list of `/leads` -> DENIED
3. Unauthenticated read of `/agents` -> DENIED
4. Unauthenticated read of draft property (`status == 'Draft'`) -> DENIED
5. Public enquiry create with `status: 'Converted'` -> DENIED
6. Public enquiry create with injected shadow field `isAdmin: true` -> DENIED
7. Public enquiry create with 10KB `message` string -> DENIED
8. Spoofed admin write with unverified email token -> DENIED
9. Non-admin creating `/admins/{uid}` to escalate privilege -> DENIED
10. Admin property create with client-backdated `createdAt` -> DENIED
11. Document ID injection with special chars or >128 bytes -> DENIED
12. Property update attempting to overwrite immutable `createdBy` -> DENIED
13. Reading another user's `/adminInvites/{otherEmail}` -> DENIED
14. Claiming a `Revoked` or `Accepted` invite into `/admins/{uid}` -> DENIED
15. Invited user escalating `accessRole` during `/admins/{uid}` self-claim -> DENIED
