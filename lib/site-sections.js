import { unstable_cache } from 'next/cache';
import { createClient as createAnonClient } from '@supabase/supabase-js';

// Which optional sections the homepage shows. The admin switches them in
// Registration > Homepage sections (stored in site_settings, key 'sections').
// Everything is HIDDEN until the admin turns it on, including when the setting
// has never been saved or cannot be read.
export const SECTION_DEFAULTS = { hr: false, workspace: false, event: false };
export const SECTION_KEYS = Object.keys(SECTION_DEFAULTS);
export const SITE_SECTIONS_TAG = 'site-sections';

export function mergeSections(value) {
  const out = { ...SECTION_DEFAULTS };
  if (value && typeof value === 'object') for (const k of SECTION_KEYS) out[k] = value[k] === true; // only a real "true" shows a section
  return out;
}

// Works with the session client or the service-role client.
export async function getSiteSections(supabase) {
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', 'sections').maybeSingle();
  return mergeSections(error ? null : data?.value);
}

// Cached, cookie-less read for the public homepage (the table is public-read).
export const getPublicSiteSections = unstable_cache(
  async () => {
    try {
      const supabase = createAnonClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
      return await getSiteSections(supabase);
    } catch {
      return { ...SECTION_DEFAULTS };
    }
  },
  ['public-site-sections'],
  { revalidate: 60, tags: [SITE_SECTIONS_TAG] }
);
