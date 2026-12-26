"use client";
import { useCallback } from "react";

// Cookies are shared between tabs. Never save a sheet from a previous workspace
// into the account that signed in most recently.
export function useWorkspaceFetch(company?: string) {
  return useCallback(
    async (url: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      if (company) headers.set("x-workspace", company);
      const response = await fetch(url, { ...init, headers });
      if (company && response.status === 401) window.location.replace("/login");
      return response;
    },
    [company],
  );
}
