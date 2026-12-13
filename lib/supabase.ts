import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Preferences } from "@capacitor/preferences";

let supabase: SupabaseClient | null = null;

const AUTH_STORAGE_PREFIX = "fable-supabase-auth:";
const REMEMBER_KEY = "fable-remember-me";

/**
 * Supabase auth storage:
 * - Remember me enabled: native persistent Preferences (SharedPreferences on Android).
 * - Remember me disabled: sessionStorage (cleared when the app/browser session ends).
 * Preferences automatically falls back to localStorage on the web.
 */
const authStorage = {
  async getItem(key: string): Promise<string | null> {
    const preference = await Preferences.get({ key: REMEMBER_KEY });
    if (preference.value === "false") {
      return typeof window === "undefined" ? null : window.sessionStorage.getItem(key);
    }
    const { value } = await Preferences.get({ key: AUTH_STORAGE_PREFIX + key });
    return value;
  },
  async setItem(key: string, value: string): Promise<void> {
    const preference = await Preferences.get({ key: REMEMBER_KEY });
    if (preference.value === "false") {
      if (typeof window !== "undefined") window.sessionStorage.setItem(key, value);
      return;
    }
    await Preferences.set({ key: AUTH_STORAGE_PREFIX + key, value });
  },
  async removeItem(key: string): Promise<void> {
    if (typeof window !== "undefined") window.sessionStorage.removeItem(key);
    await Preferences.remove({ key: AUTH_STORAGE_PREFIX + key });
  },
};

/**
 * Returns the browser-safe Supabase client.
 * Configure these values in Cloudflare Pages environment variables:
 * NEXT_PUBLIC_SUPABASE_URL
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 */
export function getSupabase(): SupabaseClient {
  if (supabase) return supabase;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  supabase = createClient(url, publishableKey, {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return supabase;
}

/** Save the user's Remember me choice before signing in. */
export async function setRememberMe(enabled: boolean): Promise<void> {
  await Preferences.set({ key: REMEMBER_KEY, value: enabled ? "true" : "false" });
}
