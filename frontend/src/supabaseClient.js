import { createClient } from '@supabase/supabase-js';

const STORAGE_URL_KEY = 'personal_work_supabase_url';
const STORAGE_ANON_KEY = 'personal_work_supabase_anon_key';

let cachedClient = null;
let lastUrl = null;
let lastKey = null;

const DEFAULT_SUPABASE_URL = 'https://njlhrjfyyueyiqfmdyqy.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_oZYorcmSZVAYozSeJkCV_g_qlYXLkEF';

/**
 * Retrieves the current Supabase configuration from localStorage, Vite env vars, or built-in defaults.
 */
export function getSupabaseConfig() {
  const localUrl = localStorage.getItem(STORAGE_URL_KEY)?.trim();
  const localKey = localStorage.getItem(STORAGE_ANON_KEY)?.trim();

  const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

  const url = localUrl || envUrl || DEFAULT_SUPABASE_URL;
  const key = localKey || envKey || DEFAULT_SUPABASE_KEY;

  return {
    url,
    key,
    isConfigured: Boolean(url && key && url.startsWith('http')),
    source: localUrl ? 'custom' : (envUrl ? 'env' : 'default'),
  };
}

/**
 * Returns true if Supabase URL and Key are available.
 */
export function isSupabaseConfigured() {
  return getSupabaseConfig().isConfigured;
}

/**
 * Returns the Supabase client instance (or null if unconfigured).
 */
export function getSupabaseClient() {
  const config = getSupabaseConfig();

  if (!config.isConfigured) {
    cachedClient = null;
    return null;
  }

  // Reuse existing client if URL and Key haven't changed
  if (cachedClient && lastUrl === config.url && lastKey === config.key) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(config.url, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
    lastUrl = config.url;
    lastKey = config.key;
    return cachedClient;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    cachedClient = null;
    return null;
  }
}

/**
 * Test the connection to the Supabase tasks table.
 */
export async function testSupabaseConnection(overrideUrl, overrideKey) {
  const url = (overrideUrl !== undefined ? overrideUrl : getSupabaseConfig().url)?.trim();
  const key = (overrideKey !== undefined ? overrideKey : getSupabaseConfig().key)?.trim();

  if (!url || !key) {
    return { success: false, message: 'Please provide both Supabase Project URL and Anon Public Key.' };
  }

  try {
    const testClient = createClient(url, key, {
      auth: { persistSession: false },
    });

    const { data, error } = await testClient
      .from('tasks')
      .select('id')
      .limit(1);

    if (error) {
      if (error.code === '42P01') {
        return {
          success: false,
          code: 'TABLE_MISSING',
          message: 'Connected to Supabase project, but the "tasks" table does not exist yet! Run the SQL schema in your Supabase SQL Editor.',
        };
      }
      return { success: false, message: error.message || 'Error querying Supabase table.' };
    }

    return { success: true, message: 'Connection successful! Supabase cloud sync is active.' };
  } catch (err) {
    return { success: false, message: err.message || 'Failed to connect to Supabase.' };
  }
}

/**
 * Save user credentials to localStorage
 */
export function saveSupabaseConfig(url, key) {
  if (url) localStorage.setItem(STORAGE_URL_KEY, url.trim());
  else localStorage.removeItem(STORAGE_URL_KEY);

  if (key) localStorage.setItem(STORAGE_ANON_KEY, key.trim());
  else localStorage.removeItem(STORAGE_ANON_KEY);

  cachedClient = null;
  lastUrl = null;
  lastKey = null;
}

/**
 * Remove stored credentials
 */
export function clearSupabaseConfig() {
  localStorage.removeItem(STORAGE_URL_KEY);
  localStorage.removeItem(STORAGE_ANON_KEY);
  cachedClient = null;
  lastUrl = null;
  lastKey = null;
}
