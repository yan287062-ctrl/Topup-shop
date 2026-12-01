import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  typeof window !== 'undefined'
    ? `${window.location.origin}/api/supabase`
    : 'https://painggyishop.cyou/api/supabase';

const supabaseAnonKey ='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxlamZoc3V3YWptemlrbXVkbWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3NjA4NzUsImV4cCI6MjEwMzMzNjg3NX0.x3EVXbqCmrq0yiGlKI6GrWadKWU9TuXKs5F3w8uJNQA';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);