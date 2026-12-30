# Aurelia Estates Security Specification (Supabase PostgreSQL & Email Auth)

## Data Invariants
1. **Public Catalog Isolation**: Only `public.properties` and `public.testimonials` rows with `status = 'Published'` are publicly readable (`anon`). Drafts, archived listings, and hidden reviews are strictly admin-only.
2. **PII Protection**: `public.enquiries`, `public.leads`, `public.site_visits`, and `public.agents` contain personal contact details (`phone`, `email`, notes). Public visitors (`anon`) hold `INSERT`-only table privileges on `enquiries` with `status = 'New'` and strict field bounds; all `SELECT`, `UPDATE`, and `DELETE` operations require `public.is_admin()`.
3. **Role-Based Access Control (RBAC)**: `public.is_admin()` checks either membership in `public.admins` (`uid = auth.uid()`) or the bootstrapped principal broker verified email (`mydeardad2001@gmail.com` with authoritative `auth.users.email_confirmed_at is not null` or top-level verified JWT `email_verified` claim — client-editable `user_metadata` is never trusted).
4. **Validation Blueprints & Temporal Integrity**:
   - PostgreSQL strictly rejects unknown/shadow columns on every request.
   - `CHECK` constraints enforce enum values, string `char_length()` caps, non-negative prices, bounded arrays (`gallery_urls <= 12`, `amenities <= 40`), and safe ID regex (`^[a-zA-Z0-9_-]{2,128}$`).
   - `enforce_temporal_integrity()` forces server `now()` for `created_at`/`updated_at` on `INSERT` and preserves `created_at` on `UPDATE`.
   - `enforce_created_by_immutable()` prevents overwriting `created_by` on `UPDATE` across `properties`, `leads`, `site_visits`, `agents`, and `testimonials`.
5. **Global Brand Configuration**: `public.site_settings` (`id = 'brand'`) is publicly readable for storefront white-labeling and writable strictly by verified admins (`is_admin()`).
6. **One-Time Broker Invitations**: `public.admin_invites` direct table access is admin-only (non-admins can never read `invite_code`). Verified invitees check status via `public.get_my_invite_status()` (returns no `invite_code`) and claim access atomically via `public.claim_admin_invite(p_invite_code)` only while `status = 'Pending'`, assigning the invite's exact `access_role` and marking it `Accepted`. `enforce_invite_immutability()` protects `email`, `invited_by`, and `created_at` on updates.

## Adversarial Test Cases ("Dirty Dozen+")
1. Unauthenticated read of `public.enquiries` -> DENIED (no `anon` SELECT grant + RLS)
2. Unauthenticated list of `public.leads` -> DENIED (no `anon` SELECT grant + RLS)
3. Unauthenticated read of `public.agents` -> DENIED (no `anon` SELECT grant + RLS)
4. Unauthenticated read of draft property (`status = 'Draft'`) -> DENIED (empty / RLS filtered)
5. Public enquiry create with `status = 'Converted'` -> DENIED (`enquiries_public_insert` CHECK)
6. Public enquiry create with injected shadow field (`isAdmin: true`) -> DENIED (strict SQL schema rejects unknown columns)
7. Public enquiry create with 10KB `message` string -> DENIED (`char_length(message) <= 1200`)
8. Spoofed admin write with unverified email token or forged `user_metadata.email_verified` -> DENIED (`email_confirmed_at` / top-level JWT only)
9. Non-admin inserting into `public.admins` to escalate privilege -> DENIED (`admins_admin_insert`)
10. Admin property create with client-backdated `created_at` -> OVERWRITTEN with server `now()` (`enforce_temporal_integrity()`)
11. Row ID injection with special chars or >128 chars -> DENIED (`*_id_format_chk` regex `^[a-zA-Z0-9_-]{2,128}$`)
12. Property update attempting to overwrite immutable `created_by` or `created_at` -> DENIED / preserved (`enforce_created_by_immutable()` & `enforce_temporal_integrity()`)
13. Reading another user's `public.admin_invites` row (or own `invite_code`) -> DENIED (`invites_read` is admin-only; `get_my_invite_status()` omits `invite_code`)
14. Claiming a `Revoked` or `Accepted` invite into `public.admins` -> DENIED (`claim_admin_invite()` locks & checks `status = 'Pending'`)
15. Invited user escalating `access_role` during `public.admins` self-claim -> DENIED (RPC assigns `v_invite.access_role` server-side)
