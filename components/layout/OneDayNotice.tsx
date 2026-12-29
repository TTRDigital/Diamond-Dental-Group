"use client";

import { useEffect, useState } from "react";

/*
 * One-time hours notice (TTR-5216): the office is open this Saturday, Dec 26, 2026, 10 am to 2 pm, and only that day.
 * It shows until 2 pm Pacific that day (22:00 UTC) and then hides itself, so nothing has to be taken down.
 * The office's regular hours (Saturday closed) are not changed.
 */
const ENDS = Date.parse("2026-12-26T22:00:00Z");

export function OneDayNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(Date.now() < ENDS);
  }, []);
  if (!show) return null;
  return (
    <div role="status" className="bg-gold-300 px-4 py-2.5 text-center text-sm font-semibold text-night-900">
      We are open this Saturday, December 26, from 10 AM to 2 PM. Call or book online to reserve your visit.
    </div>
  );
}

/** The same one-day hours as a line under the regular hours list (footer and Contact page). Hides itself with the notice. */
export function OneDayHours({ tone }: { tone: "dark" | "light" }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(Date.now() < ENDS);
  }, []);
  if (!show) return null;
  return (
    <p className={`mt-2 font-semibold ${tone === "dark" ? "text-gold-300" : "text-ink-900"}`}>
      This Saturday only, December 26: 10:00 am – 2:00 pm
    </p>
  );
}
