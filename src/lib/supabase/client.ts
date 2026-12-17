import { createBrowserClient } from "@supabase/ssr";
import { exigirConfigSupabase } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/** Cliente de Supabase para Client Components (navegador). */
export function createClient() {
  return createBrowserClient<Database>(
    exigirConfigSupabase().supabaseUrl,
    exigirConfigSupabase().supabaseKey,
  );
}
