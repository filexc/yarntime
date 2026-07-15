import type { AppData } from "./types";
import { normalizeProject, normalizeSession } from "./normalize";
import { getSupabase, isSupabaseConfigured } from "./supabase";

/**
 * Optional cloud helpers. Local mode is the default and needs no auth.
 * When Supabase is configured and the user is signed in, you can push/pull
 * AppData. Auth UI can be added later; export/import works today for multi-device.
 */
export async function pushAppDataToSupabase(data: AppData): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error("Sign in to Supabase before syncing.");
  }

  const { error: deleteSessions } = await supabase
    .from("sessions")
    .delete()
    .eq("user_id", user.id);
  if (deleteSessions) throw deleteSessions;

  const { error: deleteProjects } = await supabase
    .from("projects")
    .delete()
    .eq("user_id", user.id);
  if (deleteProjects) throw deleteProjects;

  if (data.projects.length) {
    const { error } = await supabase.from("projects").insert(
      data.projects.map((p) => ({
        id: p.id,
        user_id: user.id,
        name: p.name,
        craft_type: p.craftType,
        status: p.status,
        progress: p.progress,
        completed_at: p.completedAt,
        notes: p.notes,
        pattern_url: p.patternUrl,
        pattern_pdf_path: null,
        counters: p.counters,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
      })),
    );
    if (error) throw error;
  }

  if (data.sessions.length) {
    const { error } = await supabase.from("sessions").insert(
      data.sessions.map((s) => ({
        id: s.id,
        user_id: user.id,
        project_id: s.projectId,
        started_at: s.startedAt,
        ended_at: s.endedAt,
        duration_ms: s.durationMs,
        notes: s.notes,
        progress_before: s.progressBefore,
        progress_after: s.progressAfter,
      })),
    );
    if (error) throw error;
  }
}

export async function pullAppDataFromSupabase(): Promise<AppData | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = getSupabase();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: projects, error: pErr } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id);
  if (pErr) throw pErr;

  const { data: sessions, error: sErr } = await supabase
    .from("sessions")
    .select("*")
    .eq("user_id", user.id);
  if (sErr) throw sErr;

  return {
    version: 1,
    projects: (projects ?? []).map((p) =>
      normalizeProject({
        id: p.id,
        name: p.name,
        craftType: p.craft_type,
        status: p.status,
        progress: p.progress ?? 0,
        completedAt: p.completed_at ?? null,
        notes: p.notes ?? "",
        patternUrl: p.pattern_url,
        patternPdfName: null,
        patternPdfData: null,
        counters: Array.isArray(p.counters) ? p.counters : [],
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      }),
    ),
    sessions: (sessions ?? []).map((s) =>
      normalizeSession({
        id: s.id,
        projectId: s.project_id,
        startedAt: s.started_at,
        endedAt: s.ended_at,
        durationMs: Number(s.duration_ms),
        notes: s.notes ?? "",
        progressBefore: s.progress_before ?? null,
        progressAfter: s.progress_after ?? null,
      }),
    ),
    activeTimers: {},
    folders: [],
  };
}
