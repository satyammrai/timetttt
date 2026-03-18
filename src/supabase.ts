import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || 'https://lxyeckdcmqdyroczqgsb.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_y3L3zreWvmramcqoiTfYVg_oSkcAFeI';

export const supabase = createClient(supabaseUrl, supabaseKey);
