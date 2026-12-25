export { getSupabaseAdmin, isSupabaseBackendConfigured } from "../config/supabase";

/**
 * Centralized table & storage bucket identifiers mirroring supabase_schema.sql
 */
export const DB_TABLES = {
  PROFILES: "profiles",
} as const;

export const STORAGE_BUCKETS = {
  AVATARS: "avatars",
} as const;
