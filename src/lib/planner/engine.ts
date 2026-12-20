import type {
  ChapterInput,
  ChapterProgress,
  FitStatus,
  PlannedChapter,
  PlanResult,
  ProgressResult,
  ReplanResult,
  RescueOptionResult,
  ScheduleConfig,
  ScheduleTask,
  ScoredChapter,
  SetupValidationInput,
  SetupValidationResult,
} from './types';

const EPS = 1e-9;

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function parseTimeToMinutes(time: string, fallback = 9 * 60): number {
  const parts = time.split(':').map((p) => parseInt(p, 10));
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return fallback;
  }
  return parts[0] * 60 + parts[1];
}

export function formatMinutesToTime(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const m = String(wrapped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function computeDaysLeft(deadlineDate: string, now: Date): number {
  if (!deadlineDate) return 0;
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(`${deadlineDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  return Math.max(
    0,
    Math.ceil((target.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24))
  );
}

export function scoreChapter(chapter: ChapterInput): number {
  if (chapter.hours <= 0) return 0;
  return (chapter.importance * chapter.weakness) / chapter.hours;
}

export function scoreAndSortChapters(chapters: ChapterInput[]): ScoredChapter[] {
  const scored: ScoredChapter[] = chapters.map((ch, idx) => ({
    ...ch,
    score: scoreChapter(ch),
    originalIndex: idx,
  }));

  scored.sort((a, b) => {
    const scoreDiff = b.score - a.score;
    if (Math.abs(scoreDiff) > EPS) return scoreDiff;
    const hoursDiff = a.hours - b.hours;
    if (Math.abs(hoursDiff) > EPS) return hoursDiff;
    return a.originalIndex - b.originalIndex;
  });

  return scored;
}

export function getFitStatus(neededHours: number, availableHours: number): FitStatus {
  if (neededHours <= 0.9 * availableHours + EPS) return 'FITS';
  if (neededHours <= availableHours + EPS) return 'TIGHT';
  return 'SHORT';
}

export function getGapHours(neededHours: number, availableHours: number): number {
  return round2(Math.max(0, neededHours - availableHours));
}

export function buildPlan(chapters: ChapterInput[], availableHours: number): PlanResult {
  const safeAvailable = Math.max(0, availableHours);
  const sorted = scoreAndSortChapters(chapters);
  const neededHours = round2(
    sorted.reduce((sum, ch) => sum + (ch.hours > 0 ? ch.hours : 0), 0)
  );
  const status = getFitStatus(neededHours, safeAvailable);
  const gapHours = getGapHours(neededHours, safeAvailable);

  let remaining = safeAvailable;
  const planned: PlannedChapter[] = sorted.map((ch) => {
    if (ch.hours <= 0) {
      return { ...ch, action: 'SKIP', plannedHours: 0 };
    }
    if (remaining + EPS >= ch.hours) {
      remaining -= ch.hours;
      return { ...ch, action: 'STUDY', plannedHours: round2(ch.hours) };
    }
    const half = ch.hours * 0.5;
    if (remaining + EPS >= half) {
      remaining -= half;
      return { ...ch, action: 'SKIM', plannedHours: round2(half) };
    }
    return { ...ch, action: 'SKIP', plannedHours: 0 };
  });

  const plannedHours = round2(planned.reduce((sum, ch) => sum + ch.plannedHours, 0));
  const studyCount = planned.filter((c) => c.action === 'STUDY').length;
  const skimCount = planned.filter((c) => c.action === 'SKIM').length;
  const skipCount = planned.filter((c) => c.action === 'SKIP').length;

  return {
    chapters: planned,
    neededHours,
    availableHours: round2(safeAvailable),
    plannedHours,
    gapHours,
    status,
    studyCount,
    skimCount,
    skipCount,
    topPriority: planned[0] ?? null,
  };
}

export function computeRescueOptions(
  chapters: ChapterInput[],
  hoursPerDay: number,
  days: number
): RescueOptionResult[] {
  const safeDays = Math.max(1, Math.floor(days));
  const safeHoursPerDay = Math.max(0, hoursPerDay);
  const available = round2(safeDays * safeHoursPerDay);
  const sorted = scoreAndSortChapters(chapters);
  const needed = round2(
    sorted.reduce((sum, ch) => sum + (ch.hours > 0 ? ch.hours : 0), 0)
  );
  const gap = getGapHours(needed, available);

  // Option A: skip lowest-score chapters until gap closes (keep at least 1 chapter)
  const keptA = [...sorted];
  const skippedTitlesA: string[] = [];
  let neededA = needed;
  while (neededA > available + EPS && keptA.length > 1) {
    const removed = keptA.pop()!;
    skippedTitlesA.push(removed.title);
    neededA = round2(neededA - Math.max(0, removed.hours));
  }
  const statusA = getFitStatus(neededA, available);
  const gapA = getGapHours(neededA, available);
  const closesGapA = neededA <= available + EPS;
  const updatedA: ChapterInput[] = keptA
    .sort((a, b) => a.originalIndex - b.originalIndex)
    .map(({ score: _s, originalIndex: _i, ...rest }) => rest);

  const optionA: RescueOptionResult = {
    id: 'A',
    title: 'Option A · Skip low-priority chapters',
    tag: closesGapA ? 'Recommended' : 'Partial',
    description:
      'Focus full study time on your highest-scoring chapters and skip the lowest-priority ones.',
    neededHours: neededA,
    availableHours: available,
    status: statusA,
    gapHours: gapA,
    closesGap: closesGapA,
    changes: closesGapA
      ? [
          skippedTitlesA.length > 0
            ? `Skip: ${skippedTitlesA.join(', ')}`
            : 'No chapters need to be skipped',
          `Keep ${keptA.length} chapter${keptA.length === 1 ? '' : 's'} at full depth`,
          `Needed drops from ${needed} h to ${neededA} h`,
        ]
      : [
          skippedTitlesA.length > 0
            ? `Skipped: ${skippedTitlesA.join(', ')}`
            : 'Only 1 chapter left to keep',
          `Cannot fully close the gap (${neededA} h still needed vs ${available} h available)`,
        ],
    updatedChapters: updatedA,
  };

  // Option B: shorten the longest low-score chapters to 50% until gap closes
  const shortenCandidates = [...sorted].sort((a, b) => {
    const scoreDiff = a.score - b.score; // lowest score first
    if (Math.abs(scoreDiff) > EPS) return scoreDiff;
    const hoursDiff = b.hours - a.hours; // longest hours first on ties
    if (Math.abs(hoursDiff) > EPS) return hoursDiff;
    return b.originalIndex - a.originalIndex;
  });

  const shortenedMap = new Map<string, number>();
  const shortenedTitlesB: string[] = [];
  let neededB = needed;
  for (const ch of shortenCandidates) {
    if (neededB <= available + EPS) break;
    if (ch.hours <= 0.5) continue;
    const newHours = round2(ch.hours * 0.5);
    const saved = round2(ch.hours - newHours);
    shortenedMap.set(ch.id, newHours);
    shortenedTitlesB.push(`${ch.title} (${ch.hours} h -> ${newHours} h)`);
    neededB = round2(neededB - saved);
  }
  const statusB = getFitStatus(neededB, available);
  const gapB = getGapHours(neededB, available);
  const closesGapB = neededB <= available + EPS;
  const updatedB: ChapterInput[] = chapters.map((ch) =>
    shortenedMap.has(ch.id) ? { ...ch, hours: shortenedMap.get(ch.id)! } : { ...ch }
  );

  const optionB: RescueOptionResult = {
    id: 'B',
    title: 'Option B · Shorten long chapters',
    tag: closesGapB ? 'Balanced' : 'Partial',
    description:
      'Trim the longest low-score chapters to 50% so you still touch the material.',
    neededHours: neededB,
    availableHours: available,
    status: statusB,
    gapHours: gapB,
    closesGap: closesGapB,
    changes: closesGapB
      ? [
          ...shortenedTitlesB.map((t) => `Shorten: ${t}`),
          `Needed drops from ${needed} h to ${neededB} h`,
        ]
      : [
          ...(shortenedTitlesB.length > 0
            ? shortenedTitlesB.map((t) => `Shorten: ${t}`)
            : ['No chapters eligible to shorten']),
          `Does not close the full gap (${gapB} h still short)`,
        ],
    updatedChapters: updatedB,
  };

  // Option C: extra hours per day = ceil(gap / days left), max 16 h/day
  const extraHoursPerDay = gap > 0 ? Math.ceil(gap / safeDays) : 0;
  const newHoursPerDay = Math.min(16, round2(safeHoursPerDay + extraHoursPerDay));
  const availableC = round2(safeDays * newHoursPerDay);
  const statusC = getFitStatus(needed, availableC);
  const gapC = getGapHours(needed, availableC);
  const closesGapC = needed <= availableC + EPS;

  const optionC: RescueOptionResult = {
    id: 'C',
    title: 'Option C · Add study hours per day',
    tag: closesGapC ? 'Full coverage' : 'Maxed at 16 h/day',
    description:
      'Keep every chapter at full depth by raising your daily study hours.',
    neededHours: needed,
    availableHours: availableC,
    status: statusC,
    gapHours: gapC,
    closesGap: closesGapC,
    extraHoursPerDay: round2(newHoursPerDay - safeHoursPerDay),
    newHoursPerDay,
    changes: closesGapC
      ? [
          `Add ${round2(newHoursPerDay - safeHoursPerDay)} h per day (${safeHoursPerDay} h -> ${newHoursPerDay} h/day)`,
          `Available budget rises from ${available} h to ${availableC} h`,
          'All chapters stay at full hours',
        ]
      : [
          `Daily hours capped at 16 h/day (was ${safeHoursPerDay} h/day)`,
          `Available rises to ${availableC} h, but ${gapC} h still remains`,
        ],
    updatedChapters: chapters.map((ch) => ({ ...ch })),
  };

  return [optionA, optionB, optionC];
}

export function buildSchedule(
  plannedChapters: PlannedChapter[],
  config: ScheduleConfig
): ScheduleTask[] {
  const startMin = parseTimeToMinutes(config.startTime ?? '09:00', 9 * 60);
  const dailyStudyBudgetMin = Math.max(0, Math.round(config.hoursPerDay * 60));
  if (dailyStudyBudgetMin === 0) return [];

  const lunchStartMin = config.lunch
    ? parseTimeToMinutes(config.lunch.startTime, 12 * 60)
    : null;
  const lunchDurationMin = config.lunch ? Math.max(0, config.lunch.durationMin) : 0;

  const tasks: ScheduleTask[] = [];
  let taskCounter = 1;
  let day = 1;
  let clockMin = startMin;
  let dayStudyUsedMin = 0;
  let lunchInsertedOnDay = false;

  const maybeInsertLunch = () => {
    if (
      lunchStartMin !== null &&
      lunchDurationMin > 0 &&
      !lunchInsertedOnDay &&
      clockMin >= lunchStartMin
    ) {
      tasks.push({
        id: `t-lunch-${day}`,
        day,
        startMin: clockMin,
        endMin: clockMin + lunchDurationMin,
        startLabel: formatMinutesToTime(clockMin),
        endLabel: formatMinutesToTime(clockMin + lunchDurationMin),
        durationMin: lunchDurationMin,
        title: 'Lunch break',
        topics: 'Reset before continuing.',
        kind: 'lunch',
        status: 'todo',
      });
      clockMin += lunchDurationMin;
      lunchInsertedOnDay = true;
    }
  };

  const advanceToNextDay = () => {
    day += 1;
    clockMin = startMin;
    dayStudyUsedMin = 0;
    lunchInsertedOnDay = false;
  };

  const queue = plannedChapters.filter(
    (ch) => (ch.action === 'STUDY' || ch.action === 'SKIM') && ch.plannedHours > 0
  );

  for (const ch of queue) {
    let remainingMin = Math.round(ch.plannedHours * 60);
    let part = 1;
    const kind = ch.action === 'STUDY' ? 'study' : 'skim';

    while (remainingMin > 0) {
      maybeInsertLunch();

      let roomMin = dailyStudyBudgetMin - dayStudyUsedMin;
      if (roomMin <= 0) {
        advanceToNextDay();
        roomMin = dailyStudyBudgetMin;
      }

      // If lunch is coming up before this day finishes, split around lunch if needed
      if (
        lunchStartMin !== null &&
        lunchDurationMin > 0 &&
        !lunchInsertedOnDay &&
        clockMin < lunchStartMin &&
        clockMin + Math.min(remainingMin, roomMin) > lunchStartMin
      ) {
        const beforeLunch = lunchStartMin - clockMin;
        if (beforeLunch > 0) {
          roomMin = Math.min(roomMin, beforeLunch);
        }
      }

      const chunkMin = Math.min(remainingMin, roomMin);
      const isSplit = chunkMin < remainingMin || part > 1;
      const title = isSplit ? `${ch.title} (Part ${part})` : ch.title;

      tasks.push({
        id: `t-${taskCounter++}`,
        day,
        startMin: clockMin,
        endMin: clockMin + chunkMin,
        startLabel: formatMinutesToTime(clockMin),
        endLabel: formatMinutesToTime(clockMin + chunkMin),
        durationMin: chunkMin,
        title,
        topics: ch.topics,
        chapterId: ch.id,
        kind,
        status: 'todo',
      });

      clockMin += chunkMin;
      dayStudyUsedMin += chunkMin;
      remainingMin -= chunkMin;
      part += 1;

      maybeInsertLunch();

      // 15-min break after any task block of 2 h or more
      if (chunkMin >= 120) {
        tasks.push({
          id: `t-break-${taskCounter++}`,
          day,
          startMin: clockMin,
          endMin: clockMin + 15,
          startLabel: formatMinutesToTime(clockMin),
          endLabel: formatMinutesToTime(clockMin + 15),
          durationMin: 15,
          title: 'Short break',
          topics: 'Step away, stretch, and hydrate.',
          kind: 'break',
          status: 'todo',
        });
        clockMin += 15;
      }
    }
  }

  return tasks;
}

export function replanSchedule(
  chapters: ChapterInput[],
  currentTasks: ScheduleTask[],
  totalAvailableHours: number,
  config: ScheduleConfig
): ReplanResult {
  const snapshot = currentTasks.map((t) => ({ ...t }));
  const doneTasks = currentTasks.filter(
    (t) => t.status === 'done' && (t.kind === 'study' || t.kind === 'skim')
  );
  const doneHours = round2(
    doneTasks.reduce((sum, t) => sum + t.durationMin / 60, 0)
  );
  const remainingAvailableHours = round2(Math.max(0, totalAvailableHours - doneHours));

  // Subtract completed hours per chapter from remaining chapters
  const doneByChapter = new Map<string, number>();
  for (const t of doneTasks) {
    if (!t.chapterId) continue;
    doneByChapter.set(
      t.chapterId,
      round2((doneByChapter.get(t.chapterId) ?? 0) + t.durationMin / 60)
    );
  }

  const remainingChapters: ChapterInput[] = chapters
    .map((ch) => {
      const alreadyDone = doneByChapter.get(ch.id) ?? 0;
      const left = round2(Math.max(0, ch.hours - alreadyDone));
      return { ...ch, hours: left };
    })
    .filter((ch) => ch.hours > 0);

  const rebuiltPlan = buildPlan(remainingChapters, remainingAvailableHours);
  const rebuiltTasks = buildSchedule(rebuiltPlan.chapters, config);

  return {
    tasks: [...doneTasks.map((t) => ({ ...t })), ...rebuiltTasks],
    doneHours,
    remainingAvailableHours,
    snapshot,
  };
}

export function computeProgress(
  chapters: PlannedChapter[],
  tasks: ScheduleTask[],
  now: Date,
  planStartTime = '09:00'
): ProgressResult {
  const studyTasks = tasks.filter((t) => t.kind === 'study' || t.kind === 'skim');

  const plannedMin = studyTasks.reduce((sum, t) => sum + t.durationMin, 0);
  const doneMin = studyTasks
    .filter((t) => t.status === 'done')
    .reduce((sum, t) => sum + t.durationMin, 0);
  const skippedTaskMin = studyTasks
    .filter((t) => t.status === 'skipped')
    .reduce((sum, t) => sum + t.durationMin, 0);
  const skippedChapterMin = chapters
    .filter((c) => c.action === 'SKIP')
    .reduce((sum, c) => sum + c.hours * 60, 0);

  const plannedHours = round2(plannedMin / 60);
  const doneHours = round2(doneMin / 60);
  const leftHours = round2(Math.max(0, plannedHours - doneHours));
  const skippedHours = round2((skippedTaskMin + skippedChapterMin) / 60);
  const percent = plannedMin > 0 ? Math.round((doneMin / plannedMin) * 100) : 0;

  // Compute planned study hours up to `now` on Day 1
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = parseTimeToMinutes(planStartTime, 9 * 60);
  const plannedUpToNowMin = studyTasks
    .filter((t) => t.day === 1 && nowMin > startMin)
    .reduce((sum, t) => {
      if (nowMin >= t.endMin) return sum + t.durationMin;
      if (nowMin > t.startMin) return sum + (nowMin - t.startMin);
      return sum;
    }, 0);

  const plannedUpToNowHours = round2(plannedUpToNowMin / 60);
  const behindMin = Math.max(0, Math.round(plannedUpToNowMin - doneMin));

  const chapterRows: ChapterProgress[] = chapters.map((ch) => {
    const chTasks = studyTasks.filter((t) => t.chapterId === ch.id);
    const chPlannedMin =
      chTasks.length > 0
        ? chTasks.reduce((s, t) => s + t.durationMin, 0)
        : Math.round(ch.plannedHours * 60);
    const chDoneMin = chTasks
      .filter((t) => t.status === 'done')
      .reduce((s, t) => s + t.durationMin, 0);
    const chSkipped =
      ch.action === 'SKIP' ||
      (chTasks.length > 0 && chTasks.every((t) => t.status === 'skipped'));
    const chStatus: ChapterProgress['status'] = chSkipped
      ? 'SKIPPED'
      : chPlannedMin > 0 && chDoneMin >= chPlannedMin
        ? 'DONE'
        : chDoneMin > 0
          ? 'IN PROGRESS'
          : 'TO DO';
    return {
      chapterId: ch.id,
      title: ch.title,
      status: chStatus,
      plannedHours: round2(chPlannedMin / 60),
      doneHours: round2(chDoneMin / 60),
      percent: chPlannedMin > 0 ? Math.round((chDoneMin / chPlannedMin) * 100) : 0,
    };
  });

  return {
    plannedHours,
    doneHours,
    leftHours,
    skippedHours,
    percent,
    plannedUpToNowHours,
    isBehind: behindMin > 0,
    minutesBehind: behindMin,
    chapterRows,
  };
}

export function validateSetup(
  input: SetupValidationInput,
  now: Date
): SetupValidationResult {
  const errors: SetupValidationResult['errors'] = {};
  const selected = new Date(`${input.deadlineDate}T${input.deadlineTime || '23:59'}`);
  if (
    !input.deadlineDate ||
    Number.isNaN(selected.getTime()) ||
    selected.getTime() <= now.getTime()
  ) {
    errors.deadline = 'Choose a deadline in the future.';
  }
  if (
    !Number.isFinite(input.hoursPerDay) ||
    input.hoursPerDay < 0.5 ||
    input.hoursPerDay > 16
  ) {
    errors.hours = 'Enter between 0.5 and 16 hours per day.';
  }
  const hasValidChapter = input.chapters.some(
    (ch) => Number.isFinite(ch.hours) && ch.hours > 0
  );
  if (!hasValidChapter) {
    errors.chapters = 'Add at least 1 chapter with hours greater than 0.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
