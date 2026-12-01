import type { createClient } from "./supabase-browser";

export type ReviewWindows = {
  application_days: number | null;
  draft_days: number | null;
};

export async function getCreatorReviewWindows(
  db: ReturnType<typeof createClient>,
) {
  const { data, error } = await db
    .rpc("get_creator_review_windows")
    .single<ReviewWindows>();
  return error ? null : data;
}
