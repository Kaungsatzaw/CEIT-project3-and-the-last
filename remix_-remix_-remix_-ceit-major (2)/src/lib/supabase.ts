import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://xwzkwneahrftyptmvugh.supabase.co';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable__Ydj_zhjZZQ-3p7HL-l8tQ_L5kOuWTJ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
