
/* Supabase configuration */

const SUPABASE_URL =
    'https://hckkhewskervfwfaznoe.supabase.co';

const SUPABASE_ANON_KEY =
    'sb_publishable_WMAxQT4UPmbAKYucsIX-xQ_vvbYio1F'; 

// Create Supabase client
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);
