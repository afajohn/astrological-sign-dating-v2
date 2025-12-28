import { createClient } from '@supabase/supabase-js';
import { chromeStorage } from './chrome-storage';

// Supabase configuration - can be overridden via environment variables or manifest
const SUPABASE_URL = 
  import.meta.env.VITE_SUPABASE_URL || 
  'https://uxmaccmxrybksjvmjuan.supabase.co';

const SUPABASE_ANON_KEY = 
  import.meta.env.VITE_SUPABASE_ANON_KEY || 
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV4bWFjY214cnlia3Nqdm1qdWFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExMTI1MTAsImV4cCI6MjA3NjY4ODUxMH0.GXtOxxfhDgb-3Jt6zr5N3ddefYMctrKPN2QlZWcQeoI';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: chromeStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

