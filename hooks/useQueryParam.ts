"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/* Reads a query param without `useSearchParams`, so the shell stays
   server-rendered (no Suspense bailout, no blank first paint). It re-reads on
   mount, pathname change, browser back/forward, and the custom event the navbar
   dispatches after a same-route search. */
export const QUERY_EVENT = "settub:query";

export default function useQueryParam(name: string, initial = "") {
  const pathname = usePathname();
  const [value, setValue] = useState(initial);

  useEffect(() => {
    const read = () => {
      try {
        const params = new URLSearchParams(window.location.search);
        setValue(params.get(name) || "");
      } catch {
        setValue("");
      }
    };

    read();
    window.addEventListener("popstate", read);
    window.addEventListener(QUERY_EVENT, read);

    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener(QUERY_EVENT, read);
    };
  }, [pathname, name]);

  return value;
}
