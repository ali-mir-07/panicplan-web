export type FitStatus = 'FITS' | 'TIGHT' | 'SHORT';
export type ChapterAction = 'STUDY' | 'SKIM' | 'SKIP';
export type ScheduleKind = 'study' | 'skim' | 'break' | 'lunch';
export type TaskStatus = 'todo' | 'doing' | 'done' | 'skipped';
export type RescueOptionId = 'A' | 'B' | 'C';

export interface ChapterInput {
  id: string;
  title: string;
  topics: string;
  hours: number;
  importance: 1 | 2 | 3;
  weakness: 1 | 2 | 3;
}

export interface ScoredChapter extends ChapterInput {
  score: number;
  originalIndex: number;
}

export interface PlannedChapter extends ScoredChapter {
  action: ChapterAction;
  plannedHours: number;
}

export interface PlanResult {
  chapters: PlannedChapter[];
  neededHours: number;
  availableHours: number;
  plannedHours: number;
  gapHours: number;
  status: FitStatus;
  studyCount: number;
  skimCount: number;
  skipCount: number;
  topPriority: PlannedChapter | null;
}

export interface RescueOptionResult {
  id: RescueOptionId;
  title: string;
  tag: string;
  description: string;
  neededHours: number;
  availableHours: number;
  status: FitStatus;
  gapHours: number;
  closesGap: boolean;
  changes: string[];
  extraHoursPerDay?: number;
  newHoursPerDay?: number;
  updatedChapters: ChapterInput[];
}

export interface LunchConfig {
  startTime: string; // HH:MM
  durationMin: number;
}

export interface ScheduleConfig {
  startTime?: string; // default "09:00"
  hoursPerDay: number;
  days: number;
  lunch?: LunchConfig;
}

export interface ScheduleTask {
  id: string;
  day: number;
  startMin: number;
  endMin: number;
  startLabel: string;
  endLabel: string;
  durationMin: number;
  title: string;
  topics: string;
  chapterId?: string;
  kind: ScheduleKind;
  status: TaskStatus;
}

export interface ReplanResult {
  tasks: ScheduleTask[];
  doneHours: number;
  remainingAvailableHours: number;
  snapshot: ScheduleTask[];
}

export interface ChapterProgress {
  chapterId: string;
  title: string;
  status: 'DONE' | 'IN PROGRESS' | 'TO DO' | 'SKIPPED';
  plannedHours: number;
  doneHours: number;
  percent: number;
}

export interface ProgressResult {
  plannedHours: number;
  doneHours: number;
  leftHours: number;
  skippedHours: number;
  percent: number;
  plannedUpToNowHours: number;
  isBehind: boolean;
  minutesBehind: number;
  chapterRows: ChapterProgress[];
}

export interface SetupValidationInput {
  deadlineDate: string;
  deadlineTime: string;
  hoursPerDay: number;
  chapters: ChapterInput[];
}

export interface SetupValidationResult {
  valid: boolean;
  errors: {
    deadline?: string;
    hours?: string;
    chapters?: string;
  };
}
