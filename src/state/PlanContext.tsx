import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  buildPlan,
  buildSchedule,
  computeDaysLeft,
  computeProgress,
  computeRescueOptions,
  replanSchedule,
  type ChapterInput,
  type FitStatus,
  type PlanResult,
  type ProgressResult,
  type RescueOptionId,
  type RescueOptionResult,
  type ScheduleTask,
  type TaskStatus,
} from '../lib/planner';
import { ensureAnonymousSession } from '../lib/supabase';
import {
  deletePlan as dbDeletePlan,
  loadPlan as dbLoadPlan,
  loadPlans as dbLoadPlans,
  replaceTasksAfterReplan as dbReplaceTasks,
  savePlan as dbSavePlan,
  saveSchedule as dbSaveSchedule,
  updateTaskStatus as dbUpdateTaskStatus,
  type SavedPlanSummary,
} from '../lib/db';

export type PlanType = 'Exam' | 'Assignment' | 'Book / course' | 'Other';
export type MaterialTab = 'upload' | 'paste' | 'type';
export type MaterialErrorCode = 'UNREADABLE' | 'UNSUPPORTED' | 'TOO_LARGE' | 'RATE_LIMITED';
export type AnalysisConfidence = 'High' | 'Medium';

export interface PlanSetup {
  name: string;
  type: PlanType;
  deadlineDate: string;
  deadlineTime: string;
  hoursPerDay: number;
  startTime: string;
  daysLeft: number;
}

export interface MaterialState {
  tab: MaterialTab;
  fileName: string;
  pastedText: string;
  typedText: string;
  consent: boolean;
}

const ACTIVE_PLAN_STORAGE_KEY = 'panicplan:activePlanId';

function getFutureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

export const MATHS_SETUP: PlanSetup = {
  name: 'Calculus & Analytic Geometry Exam',
  type: 'Exam',
  deadlineDate: getFutureDate(3),
  deadlineTime: '09:00',
  hoursPerDay: 3,
  startTime: '09:00',
  daysLeft: 3,
};

export const MATHS_CHAPTERS: ChapterInput[] = [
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

const INITIAL_MATERIAL: MaterialState = {
  tab: 'upload',
  fileName: '',
  pastedText: '',
  typedText: '',
  consent: false,
};

interface PlanContextValue {
  plans: SavedPlanSummary[];
  plansLoading: boolean;
  plansError: string | null;
  savingOff: boolean;
  isSaving: boolean;
  saveError: string | null;
  activePlanId: string | null;
  setup: PlanSetup;
  material: MaterialState;
  uploadedFile: File | null;
  analysisConfidence: AnalysisConfidence | null;
  chapters: ChapterInput[];
  plan: PlanResult;
  rescueOptions: RescueOptionResult[];
  schedule: ScheduleTask[];
  progress: ProgressResult;
  activeTaskId: string;
  replanModalOpen: boolean;
  canUndoReplan: boolean;
  errorCode: MaterialErrorCode;
  availableHours: number;
  neededHours: number;
  plannedHours: number;
  gapHours: number;
  fitStatus: FitStatus;
  retryConnection: () => Promise<void>;
  refreshPlans: () => Promise<void>;
  openPlan: (planId: string) => Promise<boolean>;
  removePlan: (planId: string) => Promise<boolean>;
  persistCurrentPlan: () => Promise<string | null>;
  persistCurrentSchedule: (planIdOverride?: string | null) => Promise<void>;
  loadMathsExample: () => void;
  updateSetup: (patch: Partial<PlanSetup>) => void;
  updateMaterial: (patch: Partial<MaterialState>) => void;
  setUploadedFile: (file: File | null) => void;
  applyAnalyzedChapters: (chapters: ChapterInput[], confidence: AnalysisConfidence) => void;
  addChapter: () => void;
  updateChapter: (id: string, patch: Partial<ChapterInput>) => void;
  removeChapter: (id: string) => void;
  setChaptersFromTyped: (lines: string[]) => void;
  applyRescueOption: (optionId: RescueOptionId) => Promise<void>;
  selectActiveTask: (taskId: string) => void;
  markTaskDone: (taskId: string) => string | null;
  skipTask: (taskId: string) => string | null;
  openReplanModal: () => void;
  closeReplanModal: () => void;
  confirmReplan: () => Promise<void>;
  undoReplan: () => Promise<void>;
  setErrorCode: (code: MaterialErrorCode) => void;
  clearSaveError: () => void;
}

const PlanContext = createContext<PlanContextValue | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<SavedPlanSummary[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [savingOff, setSavingOff] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [activePlanId, setActivePlanId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(ACTIVE_PLAN_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const [setup, setSetup] = useState<PlanSetup>(MATHS_SETUP);
  const [material, setMaterial] = useState<MaterialState>(INITIAL_MATERIAL);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [analysisConfidence, setAnalysisConfidence] = useState<AnalysisConfidence | null>(null);
  const [chapters, setChapters] = useState<ChapterInput[]>(MATHS_CHAPTERS);
  const [taskStatuses, setTaskStatuses] = useState<Record<string, TaskStatus>>({});
  const [replannedTasks, setReplannedTasks] = useState<ScheduleTask[] | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<ScheduleTask[] | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<string>('t-1');
  const [replanModalOpen, setReplanModalOpen] = useState(false);
  const [errorCode, setErrorCode] = useState<MaterialErrorCode>('UNREADABLE');

  const rememberActivePlan = useCallback((id: string | null) => {
    setActivePlanId(id);
    try {
      if (id) window.localStorage.setItem(ACTIVE_PLAN_STORAGE_KEY, id);
      else window.localStorage.removeItem(ACTIVE_PLAN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const safeDays = Math.max(0, setup.daysLeft);
  const safeHoursPerDay = Number.isFinite(setup.hoursPerDay)
    ? Math.max(0, setup.hoursPerDay)
    : 0;
  const availableHours = Number((safeDays * safeHoursPerDay).toFixed(2));

  const plan = useMemo(
    () => buildPlan(chapters, availableHours),
    [chapters, availableHours]
  );

  const rescueOptions = useMemo(
    () => computeRescueOptions(chapters, safeHoursPerDay, Math.max(1, safeDays)),
    [chapters, safeHoursPerDay, safeDays]
  );

  const schedule = useMemo(() => {
    const base =
      replannedTasks ??
      buildSchedule(plan.chapters, {
        startTime: setup.startTime,
        hoursPerDay: safeHoursPerDay,
        days: Math.max(1, safeDays),
      });
    return base.map((task) =>
      taskStatuses[task.id] ? { ...task, status: taskStatuses[task.id] } : task
    );
  }, [replannedTasks, plan.chapters, setup.startTime, safeHoursPerDay, safeDays, taskStatuses]);

  const progress = useMemo(
    () => computeProgress(plan.chapters, schedule, new Date(), setup.startTime),
    [plan.chapters, schedule, setup.startTime]
  );

  const refreshPlans = useCallback(async () => {
    if (savingOff) {
      setPlansLoading(false);
      return;
    }
    setPlansLoading(true);
    setPlansError(null);
    try {
      const list = await dbLoadPlans();
      setPlans(list);
    } catch (err) {
      setPlansError(err instanceof Error ? err.message : 'Failed to load plans.');
    } finally {
      setPlansLoading(false);
    }
  }, [savingOff]);

  const openPlan = useCallback(
    async (planId: string): Promise<boolean> => {
      if (savingOff) return false;
      setSaveError(null);
      try {
        const loaded = await dbLoadPlan(planId);
        rememberActivePlan(loaded.id);
        setSetup({
          name: loaded.name,
          type: (loaded.type as PlanType) || 'Exam',
          deadlineDate: loaded.deadlineDate,
          deadlineTime: loaded.deadlineTime,
          hoursPerDay: loaded.hoursPerDay,
          startTime: loaded.startTime,
          daysLeft: loaded.daysLeft,
        });
        setChapters(loaded.chapters);
        setReplannedTasks(loaded.tasks.length > 0 ? loaded.tasks : null);
        setTaskStatuses({});
        setUndoSnapshot(null);
        const firstStudy = loaded.tasks.find(
          (t) => t.kind === 'study' || t.kind === 'skim'
        );
        setActiveTaskId(firstStudy?.id ?? 't-1');
        return true;
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Failed to open plan.');
        return false;
      }
    },
    [savingOff, rememberActivePlan]
  );

  const initSessionAndLoad = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    const sessionRes = await ensureAnonymousSession();
    if (!sessionRes.ok) {
      setSavingOff(true);
      setPlansLoading(false);
      return;
    }
    setSavingOff(false);
    try {
      const list = await dbLoadPlans();
      setPlans(list);
      const storedId = (() => {
        try {
          return window.localStorage.getItem(ACTIVE_PLAN_STORAGE_KEY);
        } catch {
          return null;
        }
      })();
      if (storedId && list.some((p) => p.id === storedId)) {
        const loaded = await dbLoadPlan(storedId);
        setActivePlanId(loaded.id);
        setSetup({
          name: loaded.name,
          type: (loaded.type as PlanType) || 'Exam',
          deadlineDate: loaded.deadlineDate,
          deadlineTime: loaded.deadlineTime,
          hoursPerDay: loaded.hoursPerDay,
          startTime: loaded.startTime,
          daysLeft: loaded.daysLeft,
        });
        setChapters(loaded.chapters);
        setReplannedTasks(loaded.tasks.length > 0 ? loaded.tasks : null);
        const firstStudy = loaded.tasks.find(
          (t) => t.kind === 'study' || t.kind === 'skim'
        );
        if (firstStudy) setActiveTaskId(firstStudy.id);
      }
    } catch (err) {
      setPlansError(err instanceof Error ? err.message : 'Could not load saved plans.');
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    void initSessionAndLoad();
  }, [initSessionAndLoad]);

  const retryConnection = useCallback(async () => {
    await initSessionAndLoad();
  }, [initSessionAndLoad]);

  const persistCurrentPlan = useCallback(async (): Promise<string | null> => {
    if (savingOff) return null;
    setIsSaving(true);
    setSaveError(null);
    try {
      const result = await dbSavePlan({
        id: activePlanId,
        name: setup.name,
        type: setup.type,
        deadlineDate: setup.deadlineDate,
        deadlineTime: setup.deadlineTime,
        hoursPerDay: safeHoursPerDay,
        startTime: setup.startTime,
        status: plan.status,
        chapters,
      });
      rememberActivePlan(result.planId);
      setChapters(result.chapters);
      setReplannedTasks(null);
      setTaskStatuses({});
      const list = await dbLoadPlans();
      setPlans(list);
      return result.planId;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save plan.');
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [
    savingOff,
    activePlanId,
    setup.name,
    setup.type,
    setup.deadlineDate,
    setup.deadlineTime,
    setup.startTime,
    safeHoursPerDay,
    plan.status,
    chapters,
    rememberActivePlan,
  ]);

  const persistCurrentSchedule = useCallback(
    async (planIdOverride?: string | null) => {
      if (savingOff) return;
      const targetPlanId = planIdOverride ?? activePlanId;
      if (!targetPlanId) return;
      setIsSaving(true);
      setSaveError(null);
      try {
        const built = buildSchedule(plan.chapters, {
          startTime: setup.startTime,
          hoursPerDay: safeHoursPerDay,
          days: Math.max(1, safeDays),
        });
        const saved = await dbSaveSchedule(targetPlanId, built);
        setReplannedTasks(saved);
        setTaskStatuses({});
        const firstStudy = saved.find(
          (t) => t.kind === 'study' || t.kind === 'skim'
        );
        if (firstStudy) setActiveTaskId(firstStudy.id);
        const list = await dbLoadPlans();
        setPlans(list);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Failed to save schedule.');
      } finally {
        setIsSaving(false);
      }
    },
    [savingOff, activePlanId, plan.chapters, setup.startTime, safeHoursPerDay, safeDays]
  );

  const removePlan = useCallback(
    async (planId: string): Promise<boolean> => {
      if (savingOff) return false;
      setSaveError(null);
      try {
        await dbDeletePlan(planId);
        if (activePlanId === planId) {
          rememberActivePlan(null);
        }
        setPlans((prev) => prev.filter((p) => p.id !== planId));
        return true;
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Failed to delete plan.');
        return false;
      }
    },
    [savingOff, activePlanId, rememberActivePlan]
  );

  const resetScheduleOverrides = () => {
    setReplannedTasks(null);
    setTaskStatuses({});
    setUndoSnapshot(null);
  };

  const loadMathsExample = () => {
    // Keep example in memory without saving until the user continues
    rememberActivePlan(null);
    setSetup(MATHS_SETUP);
    setChapters(MATHS_CHAPTERS);
    setAnalysisConfidence('Medium');
    setUploadedFile(null);
    resetScheduleOverrides();
    setActiveTaskId('t-1');
  };

  const updateSetup = (patch: Partial<PlanSetup>) => {
    setSetup((prev) => {
      const next = { ...prev, ...patch };
      if (patch.deadlineDate) {
        next.daysLeft = computeDaysLeft(patch.deadlineDate, new Date());
      }
      return next;
    });
    setReplannedTasks(null);
  };

  const updateMaterial = (patch: Partial<MaterialState>) => {
    setMaterial((prev) => ({ ...prev, ...patch }));
  };

  const applyAnalyzedChapters = (
    nextChapters: ChapterInput[],
    confidence: AnalysisConfidence
  ) => {
    setChapters(nextChapters);
    setAnalysisConfidence(confidence);
    resetScheduleOverrides();
  };

  const addChapter = () => {
    const id = `ch-${Date.now()}`;
    setChapters((prev) => [
      ...prev,
      {
        id,
        title: `Chapter ${prev.length + 1}`,
        topics: 'Add topics',
        hours: 1,
        importance: 2,
        weakness: 2,
      },
    ]);
    setReplannedTasks(null);
  };

  const updateChapter = (id: string, patch: Partial<ChapterInput>) => {
    setChapters((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, ...patch } : ch))
    );
    setReplannedTasks(null);
  };

  const removeChapter = (id: string) => {
    setChapters((prev) => prev.filter((ch) => ch.id !== id));
    setReplannedTasks(null);
  };

  const setChaptersFromTyped = (lines: string[]) => {
    const cleaned = lines.map((l) => l.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    setChapters(
      cleaned.map((title, idx) => ({
        id: `ch-typed-${idx}-${Date.now()}`,
        title,
        topics: 'Typed chapter',
        hours: 2,
        importance: 2,
        weakness: 2,
      }))
    );
    resetScheduleOverrides();
  };

  const applyRescueOption = async (optionId: RescueOptionId) => {
    const chosen = rescueOptions.find((o) => o.id === optionId);
    if (!chosen) return;
    const nextHoursPerDay =
      optionId === 'C' && chosen.newHoursPerDay !== undefined
        ? chosen.newHoursPerDay
        : safeHoursPerDay;
    const nextChapters =
      optionId === 'C' ? chapters : chosen.updatedChapters;

    if (optionId === 'C' && chosen.newHoursPerDay !== undefined) {
      setSetup((prev) => ({ ...prev, hoursPerDay: chosen.newHoursPerDay! }));
    } else {
      setChapters(chosen.updatedChapters);
    }
    resetScheduleOverrides();

    if (!savingOff && activePlanId) {
      setIsSaving(true);
      try {
        const nextPlan = buildPlan(nextChapters, Math.max(1, safeDays) * nextHoursPerDay);
        const savedPlan = await dbSavePlan({
          id: activePlanId,
          name: setup.name,
          type: setup.type,
          deadlineDate: setup.deadlineDate,
          deadlineTime: setup.deadlineTime,
          hoursPerDay: nextHoursPerDay,
          startTime: setup.startTime,
          status: nextPlan.status,
          chapters: nextChapters,
        });
        setChapters(savedPlan.chapters);
        const rebuiltPlan = buildPlan(
          savedPlan.chapters,
          Math.max(1, safeDays) * nextHoursPerDay
        );
        const rebuiltTasks = buildSchedule(rebuiltPlan.chapters, {
          startTime: setup.startTime,
          hoursPerDay: nextHoursPerDay,
          days: Math.max(1, safeDays),
        });
        const savedTasks = await dbSaveSchedule(savedPlan.planId, rebuiltTasks);
        setReplannedTasks(savedTasks);
        const list = await dbLoadPlans();
        setPlans(list);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Failed to save rescue choice.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const findNextStudyTaskId = (
    currentId: string,
    nextStatuses: Record<string, TaskStatus>
  ) => {
    const studyTasks = schedule.filter((t) => t.kind === 'study' || t.kind === 'skim');
    const idx = studyTasks.findIndex((t) => t.id === currentId);
    const next = studyTasks
      .slice(idx + 1)
      .find((t) => (nextStatuses[t.id] ?? t.status) === 'todo');
    return next ? next.id : null;
  };

  const selectActiveTask = (taskId: string) => setActiveTaskId(taskId);

  const markTaskDone = (taskId: string): string | null => {
    const nextStatuses = { ...taskStatuses, [taskId]: 'done' as TaskStatus };
    setTaskStatuses(nextStatuses);
    if (!savingOff && activePlanId) {
      void dbUpdateTaskStatus(taskId, 'done').catch((err) =>
        setSaveError(err instanceof Error ? err.message : 'Failed to update task.')
      );
    }
    const nextId = findNextStudyTaskId(taskId, nextStatuses);
    if (nextId) setActiveTaskId(nextId);
    return nextId;
  };

  const skipTask = (taskId: string): string | null => {
    const nextStatuses = { ...taskStatuses, [taskId]: 'skipped' as TaskStatus };
    setTaskStatuses(nextStatuses);
    if (!savingOff && activePlanId) {
      void dbUpdateTaskStatus(taskId, 'skipped').catch((err) =>
        setSaveError(err instanceof Error ? err.message : 'Failed to update task.')
      );
    }
    const nextId = findNextStudyTaskId(taskId, nextStatuses);
    if (nextId) setActiveTaskId(nextId);
    return nextId;
  };

  const openReplanModal = () => setReplanModalOpen(true);
  const closeReplanModal = () => setReplanModalOpen(false);

  const confirmReplan = async () => {
    const res = replanSchedule(chapters, schedule, availableHours, {
      startTime: setup.startTime,
      hoursPerDay: safeHoursPerDay,
      days: Math.max(1, safeDays),
    });
    setUndoSnapshot(res.snapshot);
    setReplannedTasks(res.tasks);
    setTaskStatuses({});
    setReplanModalOpen(false);

    if (!savingOff && activePlanId) {
      try {
        const saved = await dbReplaceTasks(activePlanId, res.tasks);
        setReplannedTasks(saved);
        const list = await dbLoadPlans();
        setPlans(list);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Failed to persist re-plan.');
      }
    }
  };

  const undoReplan = async () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot;
    setReplannedTasks(restored);
    setTaskStatuses({});
    setUndoSnapshot(null);

    if (!savingOff && activePlanId) {
      try {
        const saved = await dbReplaceTasks(activePlanId, restored);
        setReplannedTasks(saved);
        const list = await dbLoadPlans();
        setPlans(list);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Failed to undo re-plan.');
      }
    }
  };

  const clearSaveError = () => setSaveError(null);

  return (
    <PlanContext.Provider
      value={{
        plans,
        plansLoading,
        plansError,
        savingOff,
        isSaving,
        saveError,
        activePlanId,
        setup,
        material,
        uploadedFile,
        analysisConfidence,
        chapters,
        plan,
        rescueOptions,
        schedule,
        progress,
        activeTaskId,
        replanModalOpen,
        canUndoReplan: Boolean(undoSnapshot),
        errorCode,
        availableHours: plan.availableHours,
        neededHours: plan.neededHours,
        plannedHours: plan.plannedHours,
        gapHours: plan.gapHours,
        fitStatus: plan.status,
        retryConnection,
        refreshPlans,
        openPlan,
        removePlan,
        persistCurrentPlan,
        persistCurrentSchedule,
        loadMathsExample,
        updateSetup,
        updateMaterial,
        setUploadedFile,
        applyAnalyzedChapters,
        addChapter,
        updateChapter,
        removeChapter,
        setChaptersFromTyped,
        applyRescueOption,
        selectActiveTask,
        markTaskDone,
        skipTask,
        openReplanModal,
        closeReplanModal,
        confirmReplan,
        undoReplan,
        setErrorCode,
        clearSaveError,
      }}
    >
      {children}
    </PlanContext.Provider>
  );
}

export function usePlan() {
  const ctx = useContext(PlanContext);
  if (!ctx) {
    throw new Error('usePlan must be used inside PlanProvider');
  }
  return ctx;
}
