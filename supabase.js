
/* ===================================
   SUPABASE CONFIGURATION
=================================== */

const SUPABASE_URL =
    "https://vhxrbtqdndliwtapdiec.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_wtPNSyowNvkecZzL1mSrFg_o83_uMAH";

const SUPABASE_ADMIN_EMAIL =
    "hammadbaloxh4@gmail.com";

// Initialize Supabase Client
const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// Make client available globally
window.supabaseClient = supabaseClient;
window.supabaseAdminEmail = SUPABASE_ADMIN_EMAIL;

console.log("Supabase connected successfully!");
