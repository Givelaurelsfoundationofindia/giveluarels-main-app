import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = process.env.REACT_APP_LEGACY_SUPABASE_URL || process.env.REACT_APP_SUPABASE_URL || 'https://dxhhoadmmczmjxasgacu.supabase.co';
export const SUPABASE_ANON_KEY = process.env.REACT_APP_LEGACY_SUPABASE_ANON_KEY || process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR4aGhvYWRtbWN6bWp4YXNnYWN1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU0MjcyNDMsImV4cCI6MjEwMTAwMzI0M30.r1ybUuYmkd34KTepIZBYKzDxhM4r7LnWvIKfap3EV7E';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export async function supabaseStudentLogin(aadhaarNumber, password) {
  const cleanAadhaar = String(aadhaarNumber || '').replace(/\D/g, '');

  try {
    const { data: result, error: rpcError } = await supabase.rpc('student_login', {
      p_aadhaar: cleanAadhaar,
      p_password: String(password || '').trim()
    });

    if (rpcError) {
      return {
        success: false,
        message: rpcError.message || 'Authentication error from Supabase'
      };
    }

    return result || { success: false, message: 'Invalid credentials. Please try again.' };
  } catch (error) {
    return {
      success: false,
      message: error.message || 'Unable to connect to Supabase. Please check your internet connection.'
    };
  }
}
