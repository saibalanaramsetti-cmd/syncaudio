import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

let baseClient: SupabaseClient | null = null;

/**
 * Returns the base anonymous Supabase client (for public RPCs / room creation).
 */
export function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env and add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  if (!baseClient) {
    baseClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return baseClient;
}

/**
 * Returns a Supabase client scoped with capability headers (x-room-token, x-host-token)
 * so RLS policies authorize room access without any user login or service-role keys.
 */
export function getRoomScopedSupabase(
  inviteToken: string,
  hostToken?: string
): SupabaseClient {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase is not configured.');
  }
  const headers: Record<string, string> = {
    'x-room-token': inviteToken,
  };
  if (hostToken) {
    headers['x-host-token'] = hostToken;
  }
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers },
  });
}
