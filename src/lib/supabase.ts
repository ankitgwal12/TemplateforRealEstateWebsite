import { createClient, type SupabaseClient, type User as SupabaseUser } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env?.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY || '').trim();

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mydeardad2001@gmail.com';
export const PROPERTY_MEDIA_BUCKET = 'property-media';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

export interface AppUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
}

export function toAppUser(user: SupabaseUser | null): AppUser | null {
  if (!user) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const displayName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta.name === 'string' && meta.name.trim()
      ? meta.name.trim()
      : null;
  const photoURL =
    typeof meta.avatar_url === 'string' && meta.avatar_url.trim()
      ? meta.avatar_url.trim()
      : typeof meta.picture === 'string' && meta.picture.trim()
      ? meta.picture.trim()
      : null;
  return {
    uid: user.id,
    email: user.email ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
    displayName,
    photoURL,
  };
}

/**
 * Returns the initialized Supabase client or throws a clear configuration error
 * if VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing.
 */
export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase client is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file and restart the dev server.'
    );
  }
  return supabase;
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function validatePropertyImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return 'Upload a JPEG, PNG, WebP, or AVIF image.';
  }
  if (file.size <= 0) {
    return 'Selected image file is empty.';
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return 'Image must be 10 MB or smaller.';
  }
  return null;
}

function safeFileExtension(fileName: string, mimeType: string): string {
  const raw = fileName.split('.').pop()?.toLowerCase() || '';
  if (/^(jpe?g|png|webp|avif)$/.test(raw)) return raw === 'jpeg' ? 'jpg' : raw;
  switch (mimeType) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/avif':
      return 'avif';
    default:
      return 'jpg';
  }
}

export async function uploadPropertyImage(
  file: File,
  propertyCode: string
): Promise<string> {
  const validationError = validatePropertyImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }
  const client = getSupabaseClient();
  const folder = propertyCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '-') || 'LISTING';
  const ext = safeFileExtension(file.name, file.type);
  const objectId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const path = `${folder}/${objectId}.${ext}`;

  const { error } = await client.storage.from(PROPERTY_MEDIA_BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) {
    handleSupabaseError(error, 'upload', `${PROPERTY_MEDIA_BUCKET}/${path}`);
  }
  const { data } = client.storage.from(PROPERTY_MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function deletePropertyImage(publicUrl: string): Promise<void> {
  const marker = `/storage/v1/object/public/${PROPERTY_MEDIA_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return;
  const path = decodeURIComponent(publicUrl.slice(idx + marker.length).split('?')[0]);
  if (!path || path.includes('..')) return;
  const client = getSupabaseClient();
  const { error } = await client.storage.from(PROPERTY_MEDIA_BUCKET).remove([path]);
  if (error) {
    handleSupabaseError(error, 'delete', `${PROPERTY_MEDIA_BUCKET}/${path}`);
  }
}

export interface SupabaseErrorContext {
  error: string;
  operation: string;
  resource: string;
}

export function handleSupabaseError(
  error: unknown,
  operation: string,
  resource: string
): never {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error);

  const info: SupabaseErrorContext = {
    error: message,
    operation,
    resource,
  };
  console.error('Supabase Error:', JSON.stringify(info));
  throw new Error(message || `Supabase ${operation} failed on ${resource}`);
}

export async function checkSupabaseConnection(): Promise<{
  ok: boolean;
  configured: boolean;
  message?: string;
}> {
  if (!supabase) {
    return { ok: false, configured: false, message: 'Supabase env vars are not set.' };
  }
  const { error } = await supabase
    .from('site_settings')
    .select('id')
    .eq('id', 'brand')
    .maybeSingle();
  if (error) {
    return { ok: false, configured: true, message: error.message };
  }
  return { ok: true, configured: true };
}
