"use client";

import { useEffect, useRef } from "react";
import { createClient, hasSupabaseConfig } from "../lib/supabase-browser";

const storageKey = "bloomie-creator-referral";

export function getReferralVisit() {
  try {
    const visit = localStorage.getItem(storageKey);
    return visit && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(visit)
      ? visit
      : null;
  } catch {
    return null;
  }
}

export default function CreatorReferral() {
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !hasSupabaseConfig) return;
    const code = new URLSearchParams(window.location.search).get("ref");
    if (!code || !/^[A-Z0-9]{3,32}$/i.test(code)) return;
    started.current = true;
    void createClient()
      .rpc("register_creator_referral", { p_code: code })
      .then(({ data, error }) => {
        if (!error && typeof data === "string") {
          try {
            localStorage.setItem(storageKey, data);
          } catch {
            /* Referral storage is optional. */
          }
        }
      });
  }, []);
  return null;
}
