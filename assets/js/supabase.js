
/* Supabase configuration */

const SUPABASE_URL =
    'https://hckkhewskervfwfaznoe.supabase.co';

const SUPABASE_ANON_KEY =
    'YOUR_PUBLIC_SUPABASE_KEY';

// Create Supabase client
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);
