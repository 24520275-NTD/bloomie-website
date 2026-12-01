"use client";

import { useSyncExternalStore } from "react";
import { createClient, hasSupabaseConfig } from "./supabase-browser";

type Snapshot = {
  status: "loading" | "guest" | "ready" | "error" | "unavailable";
  userId: string | null;
  ids: readonly string[];
  pending: ReadonlySet<string>;
};

const initial: Snapshot = {
  status: hasSupabaseConfig ? "loading" : "unavailable",
  userId: null,
  ids: [],
  pending: new Set(),
};
let snapshot = initial;
let generation = 0;
let client: ReturnType<typeof createClient> | undefined;
const listeners = new Set<() => void>();

function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach((notify) => notify());
}

async function loadFavorites(userId: string, version: number) {
  if (!client) return;

  try {
    const { data, error } = await client
      .from("product_favorites")
      .select("product_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .order("product_id");
    if (error) throw error;
    if (version === generation) {
      publish({ ...snapshot, status: "ready", ids: data.map(({ product_id }) => product_id) });
    }
  } catch {
    if (version === generation) publish({ ...snapshot, status: "error" });
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (hasSupabaseConfig && !client) {
    client = createClient();
    client.auth.onAuthStateChange((_event, session) => {
      const userId = session?.user.id ?? null;
      if (userId === snapshot.userId && (userId !== null || snapshot.status === "guest")) return;
      const version = ++generation;
      publish({ ...initial, userId, status: userId ? "loading" : "guest" });
      // Run the query outside Supabase's auth notification callback.
      if (userId) setTimeout(() => {
        if (version === generation) void loadFavorites(userId, version);
      }, 0);
    });
  }
  return () => { listeners.delete(notify); };
}

function retryFavorites() {
  if (!snapshot.userId || snapshot.status !== "error") return;
  publish({ ...snapshot, status: "loading" });
  void loadFavorites(snapshot.userId, generation);
}

export async function changeFavorite(productId: string, saved: boolean) {
  const { userId, pending, status } = snapshot;
  if (!client || !userId || status !== "ready" || pending.has(productId)) return;

  const version = generation;
  publish({ ...snapshot, pending: new Set([...pending, productId]) });
  try {
    const table = client.from("product_favorites");
    const { error } = saved
      ? await table.upsert({ user_id: userId, product_id: productId }, {
          onConflict: "user_id,product_id",
          ignoreDuplicates: true,
        })
      : await table.delete().eq("user_id", userId).eq("product_id", productId);
    if (error) throw error;

    if (version === generation) {
      const remaining = snapshot.ids.filter((id) => id !== productId);
      publish({ ...snapshot, ids: saved ? [productId, ...remaining] : remaining });
    }
  } finally {
    if (version === generation) {
      const remaining = new Set(snapshot.pending);
      remaining.delete(productId);
      publish({ ...snapshot, pending: remaining });
    }
  }
}

export function useFavorites() {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => initial);
  return { ...state, retry: retryFavorites };
}
