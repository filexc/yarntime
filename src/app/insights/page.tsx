"use client";

import { useState } from "react";
import { ActivityCalendar } from "@/components/ActivityCalendar";
import { TrendsPanel } from "@/components/TrendsPanel";
import { useStore } from "@/context/StoreContext";
import type { TrendsRange } from "@/lib/types";

export default function InsightsPage() {
  const { ready, projects, sessions } = useStore();
  const [range, setRange] = useState<TrendsRange>("30d");

  if (!ready) {
    return <p className="text-sm text-muted">Loading…</p>;
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="animate-fade-up">
        <h1 className="font-[family-name:var(--font-fraunces)] text-2xl text-ink sm:text-3xl">
          Insights
        </h1>
        <p className="mt-1 text-sm text-muted">
          See what you worked on by day, completions, and how your time adds up.
        </p>
      </div>

      <ActivityCalendar projects={projects} sessions={sessions} />
      <TrendsPanel
        projects={projects}
        sessions={sessions}
        range={range}
        onRangeChange={setRange}
      />
    </div>
  );
}
