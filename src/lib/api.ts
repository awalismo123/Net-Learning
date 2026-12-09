"use client";

/**
 * Client-side data API. The browser talks to Supabase directly with the
 * publishable/anon key — Row Level Security enforces access on every query.
 */
import { createClient } from "@/lib/supabase/client";
import type { GlossaryTerm, Lab, Module, UserProgress } from "@/lib/types";

async function requireUserId(): Promise<string> {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) throw new Error("You need to be signed in to do that.");
  return session.user.id;
}

/** All curriculum modules, ordered by their position in the track. */
export async function fetchModules(): Promise<Module[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("modules")
    .select("*")
    .order("order_index", { ascending: true });

  if (error) throw new Error(`Failed to load modules: ${error.message}`);
  return (data ?? []) as Module[];
}

/** A single module for the lesson page. */
export async function fetchModule(id: string): Promise<Module | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("modules")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Failed to load module: ${error.message}`);
  return data as Module | null;
}

/** Interactive labs joined with their module for context. */
export async function fetchLabs(): Promise<Lab[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("labs")
    .select("*, modules(id, title, order_index, difficulty_level)")
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Failed to load labs: ${error.message}`);
  return (data ?? []) as Lab[];
}

/** Glossary terms in curriculum order. */
export async function fetchGlossary(): Promise<GlossaryTerm[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("glossary_terms")
    .select("*")
    .order("order_index", { ascending: true });

  if (error) throw new Error(`Failed to load glossary: ${error.message}`);
  return (data ?? []) as GlossaryTerm[];
}

/** Progress rows for the signed-in user (RLS scopes them automatically). */
export async function fetchMyProgress(): Promise<UserProgress[]> {
  const userId = await requireUserId();
  const supabase = createClient();
  const { data, error } = await supabase
    .from("user_progress")
    .select("*")
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to load progress: ${error.message}`);
  return (data ?? []) as UserProgress[];
}

/** Upserts the signed-in user's progress row for a module. */
export async function saveModuleProgress(
  moduleId: string,
  isCompleted: boolean
): Promise<void> {
  const userId = await requireUserId();
  const supabase = await createClient();
  const { error } = await supabase.from("user_progress").upsert(
    {
      user_id: userId,
      module_id: moduleId,
      is_completed: isCompleted,
      last_visited: new Date().toISOString(),
    },
    { onConflict: "user_id,module_id" }
  );

  if (error) throw new Error(`Failed to save progress: ${error.message}`);
}
