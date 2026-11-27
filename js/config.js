// Supabase settings – see supabase/SETUP.md.
// This is OneDB, the one Supabase project shared by all my apps (same URL and anon key as billSplit / myExpenses).
// The anon key is safe to publish: row-level security (supabase/schema.sql) protects each person's data.
// Never put the service_role key here. Leave both empty to run without cloud features (projects then save in this browser only).
export const SUPABASE_URL = 'https://knhhgslvuyiqaotlyvez.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtuaGhnc2x2dXlpcWFvdGx5dmV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5NjM0MjgsImV4cCI6MjEwNzUzOTQyOH0.XNXJ9SlMVDRGeZ_usuqU27TGHA26l-UGjHVVz4PUgQ0';
