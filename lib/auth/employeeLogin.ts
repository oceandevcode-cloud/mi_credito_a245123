import { createClient } from '@/lib/supabase/client';

const LOGIN_DOMAIN = 'micredito.local';

export async function signInWithEmployeeNumber(employeeNumber: string, password: string) {
  const normalized = employeeNumber.trim().toLowerCase();
  const email = `${normalized}@${LOGIN_DOMAIN}`;
  return createClient().auth.signInWithPassword({ email, password: password.trim() });
}
