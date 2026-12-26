/**
 * Pure helpers to sanitize Firestore document payloads so client-only fields (`id`)
 * and immutable server-managed fields (`createdAt`, `updatedAt`, `createdBy`) never
 * trip `hasOnly(...)` or immutability checks in `firestore.rules`.
 */

export function stripUndefinedFields(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function prepareDocForCreate(
  baseRecord: Record<string, unknown>,
  uid?: string,
  includeCreatedBy = true
): Record<string, unknown> {
  const clean = stripUndefinedFields(baseRecord);
  delete clean.id;
  delete clean.createdAt;
  delete clean.updatedAt;
  if (includeCreatedBy) {
    if (uid) {
      clean.createdBy = uid;
    }
  } else {
    delete clean.createdBy;
  }
  return clean;
}

export function prepareDocForUpdate(updates: Record<string, unknown>): Record<string, unknown> {
  const clean = stripUndefinedFields(updates);
  delete clean.id;
  delete clean.createdAt;
  delete clean.updatedAt;
  delete clean.createdBy;
  return clean;
}
