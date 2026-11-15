import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
 * Sunucu tarafı Supabase bağlantısı.
 * Gizli anahtar (secret / service_role) yalnızca sunucuda kullanılır, tarayıcıya asla gitmez.
 * Tabloda RLS açık ve hiçbir politika yok: Dışarıdan doğrudan erişim tamamen kapalıdır.
 */
let istemci: SupabaseClient | undefined;

export function supabase(): SupabaseClient {
  if (istemci) return istemci;
  const url = process.env.SUPABASE_URL;
  const anahtar = process.env.SUPABASE_SECRET_KEY;
  if (!url || !anahtar) {
    throw new Error("SUPABASE_URL ve SUPABASE_SECRET_KEY .env.local dosyasında tanımlı olmalı.");
  }
  istemci = createClient(url, anahtar, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return istemci;
}
