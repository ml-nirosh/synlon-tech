"use client";

// Silent startup component mounted in layout.tsx.
// Fetches the current user session and live store settings once when the app loads.

import { useEffect } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { useSettingsStore } from "@/store/useSettingsStore";

export function AuthInitializer() {
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const fetchSettings = useSettingsStore((s) => s.fetchSettings);

  useEffect(() => {
    void fetchMe();
    void fetchSettings();
  }, [fetchMe, fetchSettings]);

  return null;
}