/* supabase.js — config + client
 * 1. Create a project at https://supabase.com
 * 2. Project Settings > API: copy the Project URL and the "anon public" key below
 * 3. Run sql/schema.sql in the SQL Editor
 * Never put the service_role key in front-end code.
 */
const SUPABASE_URL = 'https://daxtalbsyfkloujiwwou.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_oHiHBYBZxCMr0hK6KwjydQ_iuvxVvdA';

// `supabase` global comes from the CDN script loaded before this file.
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
