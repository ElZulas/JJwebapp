"use client";

import { useEffect } from "react";

import { initFirebaseAnalytics } from "@/lib/firebase/analytics";

/**
 * Monte único para Google Analytics (Firebase). Sin UI.
 */
export function FirebaseAnalyticsInit() {
  useEffect(() => {
    void initFirebaseAnalytics();
  }, []);

  return null;
}
