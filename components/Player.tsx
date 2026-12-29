"use client";

import { useEffect, useRef } from "react";

export function Html5Player({
  src,
  titleId,
  startAt = 0,
}: {
  src: string;
  titleId: string;
  startAt?: number;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (startAt > 2) el.currentTime = startAt;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") history.back();
      if (e.key === " " && document.activeElement === el) {
        e.preventDefault();
        if (el.paused) void el.play();
        else el.pause();
      }
      if (e.key === "f") void el.requestFullscreen?.();
    };
    window.addEventListener("keydown", onKey);
    let last = 0;
    const onTime = () => {
      const now = Date.now();
      if (now - last < 4000) return;
      last = now;
      void fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: titleId,
          seconds: el.currentTime,
          duration: el.duration || 0,
        }),
      });
    };
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("pause", onTime);
    return () => {
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("pause", onTime);
    };
  }, [src, startAt, titleId]);

  return (
    <video
      ref={ref}
      className="h-full w-full bg-black"
      src={src}
      controls
      playsInline
      preload="metadata"
    >
      Your browser cannot play this MP4.
    </video>
  );
}

export function YoutubePlayer({ youtubeKey }: { youtubeKey: string }) {
  return (
    <iframe
      className="h-full w-full"
      src={`https://www.youtube.com/embed/${youtubeKey}?autoplay=1&rel=0`}
      title="Trailer"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
}
