"use client";

import { useEffect, useState } from "react";
import type { createClient } from "../../lib/supabase-browser";

export function useCreatorAdminSessionVersion(
  supabase: ReturnType<typeof createClient>,
) {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let previousUserId: string | null | undefined;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const userId = session?.user.id ?? null;
      // Remount so in-flight reads and edits only affect the old instance.
      if (
        userId !== previousUserId &&
        (previousUserId !== undefined || event !== "INITIAL_SESSION")
      ) {
        setVersion((current) => current + 1);
      }
      previousUserId = userId;
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  return version;
}
