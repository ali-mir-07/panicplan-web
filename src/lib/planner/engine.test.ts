import { describe, expect, it } from 'vitest';
import {
  buildPlan,
  buildSchedule,
  computeDaysLeft,
  computeProgress,
  computeRescueOptions,
  getFitStatus,
  replanSchedule,
  scoreAndSortChapters,
  validateSetup,
  type ChapterInput,
} from './index';

const MATHS_FIXTURE: ChapterInput[] = [
  {
    id: 'ch-vectors',
    title: 'Vectors',
    topics: 'Dot and cross product, projections, applications',
    hours: 2,
    importance: 2,
    weakness: 3,
  },
  {
    id: 'ch-limits',
    title: 'Limits',
    topics: 'Limit laws, one-sided limits, continuity',
    hours: 1,
    importance: 2,
    weakness: 1,
  },
  {
    id: 'ch-diff',
    title: 'Differentiation',
    topics: 'Rules, chain rule, tangents, maxima and minima',
    hours: 3,
    importance: 3,
    weakness: 2,
  },
  {
    id: 'ch-int',
    title: 'Integration',
    topics: 'Methods, definite integrals, area under a curve',
    hours: 4,
    importance: 3,
    weakness: 3,
  },
  {
    id: 'ch-analytic',
    title: 'Analytic Geometry',
    topics: 'Straight lines, circles, conics',
    hours: 6,
    importance: 3,
    weakness: 3,
  },
];

describe('planner engine — fixture from docs/LOGIC.md', () => {
  it('scores, sorts, fills and computes gap exactly for Maths fixture (9 h)', () => {
    const plan = buildPlan(MATHS_FIXTURE, 9);

    expect(plan.chapters.map((c) => c.title)).toEqual([
      'Vectors',
      'Integration',
      'Limits',
      'Differentiation',
      'Analytic Geometry',
    ]);
    expect(plan.chapters.map((c) => c.score)).toEqual([3.0, 2.25, 2.0, 2.0, 1.5]);
    expect(plan.chapters.map((c) => c.action)).toEqual([
      'STUDY',
      'STUDY',
      'STUDY',
      'SKIM',
      'SKIP',
    ]);
    expect(plan.chapters[3].plannedHours).toBe(1.5);
    expect(plan.chapters[4].plannedHours).toBe(0);
    expect(plan.neededHours).toBe(16);
    expect(plan.availableHours).toBe(9);
    expect(plan.status).toBe('SHORT');
    expect(plan.gapHours).toBe(7);
    expect(plan.plannedHours).toBe(8.5);
  });
});

describe('scoreAndSortChapters — ties and edge cases', () => {
  it('breaks ties by fewer hours first, then original order', () => {
    const chapters: ChapterInput[] = [
      { id: 'a', title: 'A', topics: '', hours: 2, importance: 2, weakness: 2 }, // score 2, h 2
      { id: 'b', title: 'B', topics: '', hours: 1, importance: 1, weakness: 2 }, // score 2, h 1
      { id: 'c', title: 'C', topics: '', hours: 2, importance: 2, weakness: 2 }, // score 2, h 2
    ];
    const sorted = scoreAndSortChapters(chapters);
    expect(sorted.map((c) => c.id)).toEqual(['b', 'a', 'c']);
  });

  it('handles empty chapter list', () => {
    const plan = buildPlan([], 9);
    expect(plan.chapters).toEqual([]);
    expect(plan.neededHours).toBe(0);
    expect(plan.plannedHours).toBe(0);
    expect(plan.gapHours).toBe(0);
    expect(plan.status).toBe('FITS');
    expect(plan.topPriority).toBeNull();
  });

  it('handles single chapter', () => {
    const one: ChapterInput[] = [
      { id: 's', title: 'Solo', topics: 'All', hours: 4, importance: 3, weakness: 3 },
    ];
    const fits = buildPlan(one, 5);
    expect(fits.status).toBe('FITS');
    expect(fits.chapters[0].action).toBe('STUDY');

    const skim = buildPlan(one, 2.5);
    expect(skim.status).toBe('SHORT');
    expect(skim.chapters[0].action).toBe('SKIM');
    expect(skim.chapters[0].plannedHours).toBe(2);
  });
});

describe('fit status boundaries', () => {
  it('returns FITS at <= 90%, TIGHT between 90% and 100%, SHORT above 100%', () => {
    expect(getFitStatus(9, 10)).toBe('FITS');
    expect(getFitStatus(9.01, 10)).toBe('TIGHT');
    expect(getFitStatus(10, 10)).toBe('TIGHT');
    expect(getFitStatus(10.01, 10)).toBe('SHORT');
  });

  it('marks all chapters STUDY when everything fits', () => {
    const plan = buildPlan(MATHS_FIXTURE, 20);
    expect(plan.status).toBe('FITS');
    expect(plan.gapHours).toBe(0);
    expect(plan.chapters.every((c) => c.action === 'STUDY')).toBe(true);
    expect(plan.plannedHours).toBe(16);
  });
});

describe('computeRescueOptions', () => {
  it('computes options A, B, C honestly for the Maths fixture', () => {
    const [optA, optB, optC] = computeRescueOptions(MATHS_FIXTURE, 3, 3);

    // Option A skips Analytic Geometry (6 h) -> 10 h needed vs 9 h avail -> skips next lowest (Differentiation 3 h) -> 7 h <= 9 h
    expect(optA.id).toBe('A');
    expect(optA.closesGap).toBe(true);
    expect(optA.neededHours).toBe(7);
    expect(optA.availableHours).toBe(9);
    expect(optA.status).toBe('FITS');

    // Option B shortens low-score chapters to 50%
    expect(optB.id).toBe('B');
    expect(optB.neededHours).toBeLessThanOrEqual(9);
    expect(optB.closesGap).toBe(true);

    // Option C adds ceil(7 / 3) = 3 h/day -> 6 h/day -> 18 h available
    expect(optC.id).toBe('C');
    expect(optC.extraHoursPerDay).toBe(3);
    expect(optC.newHoursPerDay).toBe(6);
    expect(optC.availableHours).toBe(18);
    expect(optC.status).toBe('FITS');
    expect(optC.closesGap).toBe(true);
  });

  it('reports honestly when options A, B, C cannot close the gap', () => {
    const huge: ChapterInput[] = [
      { id: 'h1', title: 'Huge', topics: '', hours: 50, importance: 3, weakness: 3 },
    ];
    const [optA, optB, optC] = computeRescueOptions(huge, 3, 2); // 6 h available

    expect(optA.closesGap).toBe(false);
    expect(optA.status).toBe('SHORT');
    expect(optB.closesGap).toBe(false);
    expect(optB.status).toBe('SHORT');
    expect(optC.newHoursPerDay).toBe(16);
    expect(optC.availableHours).toBe(32);
    expect(optC.closesGap).toBe(false);
    expect(optC.status).toBe('SHORT');
  });
});

describe('buildSchedule', () => {
  it('inserts 15-min break after >= 2 h task and spills long task into day 2', () => {
    const plan = buildPlan(MATHS_FIXTURE, 9);
    const tasks = buildSchedule(plan.chapters, {
      startTime: '09:00',
      hoursPerDay: 3,
      days: 3,
    });

    // First task: Vectors 2 h (09:00-11:00) -> followed by 15-min break
    expect(tasks[0].title).toBe('Vectors');
    expect(tasks[0].startLabel).toBe('09:00');
    expect(tasks[0].endLabel).toBe('11:00');
    expect(tasks[1].kind).toBe('break');
    expect(tasks[1].durationMin).toBe(15);

    // Integration (4 h) should split across day 1 (1 h left) and day 2 (3 h)
    const intTasks = tasks.filter((t) => t.chapterId === 'ch-int');
    expect(intTasks.length).toBeGreaterThanOrEqual(2);
    expect(intTasks[0].day).toBe(1);
    expect(intTasks[1].day).toBe(2);
  });

  it('inserts optional lunch block inside daily window', () => {
    const plan = buildPlan(MATHS_FIXTURE, 9);
    const tasks = buildSchedule(plan.chapters, {
      startTime: '09:00',
      hoursPerDay: 4,
      days: 3,
      lunch: { startTime: '12:00', durationMin: 30 },
    });
    const lunch = tasks.find((t) => t.kind === 'lunch');
    expect(lunch).toBeDefined();
    expect(lunch?.durationMin).toBe(30);
  });
});

describe('replanSchedule & undo', () => {
  it('keeps done tasks, removes skipped, preserves snapshot for undo', () => {
    const plan = buildPlan(MATHS_FIXTURE, 9);
    const initial = buildSchedule(plan.chapters, {
      startTime: '09:00',
      hoursPerDay: 3,
      days: 3,
    });

    // Mark first task (Vectors, 2 h) done and second study task skipped
    const modified = initial.map((t) => {
      if (t.chapterId === 'ch-vectors') return { ...t, status: 'done' as const };
      if (t.chapterId === 'ch-int') return { ...t, status: 'skipped' as const };
      return t;
    });

    const result = replanSchedule(MATHS_FIXTURE, modified, 9, {
      startTime: '09:00',
      hoursPerDay: 3,
      days: 3,
    });

    expect(result.doneHours).toBe(2);
    expect(result.remainingAvailableHours).toBe(7);
    expect(result.tasks.some((t) => t.chapterId === 'ch-vectors' && t.status === 'done')).toBe(
      true
    );
    expect(result.snapshot).toEqual(modified);
  });
});

describe('computeProgress', () => {
  it('reports percent, done/left/skipped hours, and minutes behind', () => {
    const plan = buildPlan(MATHS_FIXTURE, 9);
    const tasks = buildSchedule(plan.chapters, {
      startTime: '09:00',
      hoursPerDay: 3,
      days: 3,
    });

    // At 10:00 on Day 1, 60 min of study is planned up to now; 0 done => 60 min behind
    const behindNow = new Date(2026, 11, 20, 10, 0, 0);
    const progressBehind = computeProgress(plan.chapters, tasks, behindNow, '09:00');
    expect(progressBehind.plannedHours).toBe(8.5);
    expect(progressBehind.doneHours).toBe(0);
    expect(progressBehind.leftHours).toBe(8.5);
    expect(progressBehind.skippedHours).toBe(6); // Analytic Geometry skipped
    expect(progressBehind.isBehind).toBe(true);
    expect(progressBehind.minutesBehind).toBe(60);

    // At 08:30 before start, not behind
    const earlyNow = new Date(2026, 11, 20, 8, 30, 0);
    const progressEarly = computeProgress(plan.chapters, tasks, earlyNow, '09:00');
    expect(progressEarly.isBehind).toBe(false);
    expect(progressEarly.minutesBehind).toBe(0);
  });
});

describe('validateSetup & computeDaysLeft', () => {
  it('validates future deadline, hours 0.5-16, and at least 1 chapter > 0 h', () => {
    const now = new Date('2026-12-20T12:00:00');
    const bad = validateSetup(
      {
        deadlineDate: '2026-12-19',
        deadlineTime: '09:00',
        hoursPerDay: 20,
        chapters: [],
      },
      now
    );
    expect(bad.valid).toBe(false);
    expect(bad.errors.deadline).toBeTruthy();
    expect(bad.errors.hours).toBeTruthy();
    expect(bad.errors.chapters).toBeTruthy();

    const good = validateSetup(
      {
        deadlineDate: '2026-12-23',
        deadlineTime: '09:00',
        hoursPerDay: 3,
        chapters: MATHS_FIXTURE,
      },
      now
    );
    expect(good.valid).toBe(true);
    expect(computeDaysLeft('2026-12-23', now)).toBe(3);
  });
});
