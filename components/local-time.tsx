"use client";

import { useEffect, useState } from "react";

function formatNow(timezone: string) {
  const now = new Date();
  const options = timezone ? { timeZone: timezone } : undefined;
  const time = new Intl.DateTimeFormat("en-GB", {
    ...options,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  let zone = "";
  try {
    zone =
      new Intl.DateTimeFormat("en-GB", {
        ...options,
        timeZoneName: "shortOffset",
      })
        .formatToParts(now)
        .find((part) => part.type === "timeZoneName")?.value ?? "";
  } catch {
    zone = "";
  }
  return zone ? `${time} ${zone}` : time;
}

/**
 * The owner's local time on the card. The server render can only guess, so the
 * first paint shows a placeholder and the real clock arrives after mount: that
 * keeps hydration honest and avoids a timezone mismatch warning. It ticks every
 * 20 s, which is enough for a minute field and costs nothing.
 */
export function LocalTime({
  timezone,
  className = "",
}: {
  timezone: string;
  className?: string;
}) {
  const [label, setLabel] = useState("--:--");

  useEffect(() => {
    const update = () => {
      try {
        setLabel(formatNow(timezone));
      } catch {
        setLabel(formatNow(""));
      }
    };
    update();
    const timer = window.setInterval(update, 20_000);
    return () => window.clearInterval(timer);
  }, [timezone]);

  return <span className={`tabular-nums ${className}`}>{label}</span>;
}
