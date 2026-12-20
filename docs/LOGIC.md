# Planner logic (pure TS in src/lib/planner, deterministic, `now` passed in)
- score = importance × weakness ÷ hours. Sort descending; ties: fewer hours first, then original order.
- needed = sum of hours; available = days × hours/day. Status: FITS if needed <= 0.9×available; TIGHT if needed > 0.9×available and <= available; SHORT if needed > available. gap = needed − available.
- Fill in score order with remaining = available: Study (full hours) if remaining >= hours; else Skim (0.5×hours) if remaining >= 0.5×hours; else Skip. Planned hours subtract from remaining.
- Rescue when SHORT: A) skip lowest-score chapters until gap closes (keep at least 1 chapter). B) shorten the longest low-score chapters to 50% until gap closes (report honestly if it cannot close). C) extra hours per day = ceil(gap / days left), max 16 h/day. Each returns an "after your choice" result (needed, available, status).
- Schedule: tasks in priority order inside the daily window from start time (default 09:00); 15-min break after any task of 2 h or more; optional lunch set by the user; tasks longer than the day's remaining window split and continue next day.
- Re-plan: keep done tasks; rebuild the rest with available = total available − hours already done; keep one undo snapshot.
- Progress: percent = done planned hours ÷ total planned hours; behind = done hours < planned hours up to now (report minutes behind).
- Gemini contract (P4): {chapters:[{title, topics[] (max 6), estimatedHours (0.5 to 8)}]} max 25 chapters; errors UNREADABLE | UNSUPPORTED | TOO_LARGE | RATE_LIMITED.
Fixture (available 9 h): order Vectors(3.0), Integration(2.25), Limits(2.0), Differentiation(2.0), Analytic Geometry(1.5). Result: Vectors, Integration, Limits = Study; Differentiation = Skim 1.5 h; Analytic Geometry = Skip. needed 16 h, SHORT, gap 7 h. Planned 8.5 h.
