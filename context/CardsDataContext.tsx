"use client";

import React, { createContext, useEffect, useState } from "react";
import api from "@/lib/api";
import type { Video } from "@/types";

export const CardsDataContext = createContext<Video[]>([]);

/* Second context so consumers can tell "still fetching" apart from "genuinely
   no such video". Without it the watch page paints "Video not found" during the
   first render, because the feed is fetched on the client. */
export const CardsLoadedContext = createContext(false);

/* The provider exposes exactly the shape the existing components already read
   (id, title, views, time, author, thumbnail, profile, likes, dislikes,
   followerCount, followChannelName, description, comments). That mapping lives
   in the server presenter, so no component had to change. */
const CardsDataContextProvider = ({ children }: { children: React.ReactNode }) => {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api
      .get("/videos?limit=50")
      .then((response) => {
        if (!cancelled) setVideos(Array.isArray(response?.data) ? response.data : []);
      })
      .catch(() => {
        /* API down or offline: render an empty feed instead of crashing. */
        if (!cancelled) setVideos([]);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <CardsLoadedContext.Provider value={loaded}>
      <CardsDataContext.Provider value={videos}>{children}</CardsDataContext.Provider>
    </CardsLoadedContext.Provider>
  );
};

export default CardsDataContextProvider;
