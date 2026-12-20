import { supabase } from './supabase';
import {
  computeDaysLeft,
  formatMinutesToTime,
  round2,
  type ChapterInput,
  type FitStatus,
  type ScheduleKind,
  type ScheduleTask,
  type TaskStatus,
} from './planner';

export interface PlanDraft {
  id?: string | null;
  name: string;
  type: string;
  deadlineDate: string;
  deadlineTime: string;
  hoursPerDay: number;
  startTime: string;
  status: FitStatus;
  chapters: ChapterInput[];
}

export interface DbPlanRow {
  id: string;
  user_id: string;
  name: string;
  type: string;
  deadline_at: string;
  hours_per_day: number;
  start_time: string;
  status: FitStatus;
  created_at: string;
}

export interface DbChapterRow {
  id: string;
  plan_id: string;
  title: string;
  topics: string[] | string;
  hours: number;
  importance: number;
  weakness: number;
  position: number;
}

export interface DbTaskRow {
  id: string;
  plan_id: string;
  chapter_id: string | null;
  day: number;
  start_min: number;
  duration_min: number;
  title: string;
  topics: string;
  kind: ScheduleKind;
  status: TaskStatus;
}

export interface SavedPlanSummary {
  id: string;
  title: string;
  dueLabel: string;
  status: FitStatus;
  neededHours: number;
  availableHours: number;
  percentDone: number;
}

export interface LoadedPlan {
  id: string;
  name: string;
  type: string;
  deadlineDate: string;
  deadlineTime: string;
  hoursPerDay: number;
  startTime: string;
  daysLeft: number;
  status: FitStatus;
  chapters: ChapterInput[];
  tasks: ScheduleTask[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(id?: string | null): id is string {
  return Boolean(id && UUID_RE.test(id));
}

function topicsToArray(topics: string): string[] {
  return topics
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

function topicsToString(topics: string[] | string): string {
  if (Array.isArray(topics)) return topics.join(', ');
  return topics || '';
}

function parseDeadlineIso(iso: string): { deadlineDate: string; deadlineTime: string } {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 3);
    return {
      deadlineDate: fallback.toISOString().slice(0, 10),
      deadlineTime: '09:00',
    };
  }
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return { deadlineDate: `${yyyy}-${mm}-${dd}`, deadlineTime: `${hh}:${min}` };
}

function mapTaskRow(row: DbTaskRow): ScheduleTask {
  const endMin = row.start_min + row.duration_min;
  return {
    id: row.id,
    day: row.day,
    startMin: row.start_min,
    endMin,
    startLabel: formatMinutesToTime(row.start_min),
    endLabel: formatMinutesToTime(endMin),
    durationMin: row.duration_min,
    title: row.title || (row.kind === 'break' ? 'Short break' : row.kind === 'lunch' ? 'Lunch break' : 'Study task'),
    topics: row.topics || '',
    chapterId: row.chapter_id ?? undefined,
    kind: row.kind,
    status: row.status,
  };
}

function mapChapterRow(row: DbChapterRow): ChapterInput {
  const imp = Math.min(3, Math.max(1, Number(row.importance) || 2)) as 1 | 2 | 3;
  const weak = Math.min(3, Math.max(1, Number(row.weakness) || 2)) as 1 | 2 | 3;
  return {
    id: row.id,
    title: row.title,
    topics: topicsToString(row.topics),
    hours: Number(row.hours) || 0,
    importance: imp,
    weakness: weak,
  };
}

export async function savePlan(
  draft: PlanDraft
): Promise<{ planId: string; chapters: ChapterInput[] }> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const deadlineIso = new Date(
    `${draft.deadlineDate}T${draft.deadlineTime || '09:00'}:00`
  ).toISOString();

  const planPayload = {
    name: draft.name.trim() || 'Untitled Rescue Plan',
    type: draft.type,
    deadline_at: deadlineIso,
    hours_per_day: draft.hoursPerDay,
    start_time: draft.startTime || '09:00',
    status: draft.status,
  };

  let planId: string;
  if (isUuid(draft.id)) {
    const { data, error } = await supabase
      .from('plans')
      .update(planPayload)
      .eq('id', draft.id)
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    planId = data.id;

    // Replace chapters cleanly (never store uploaded file contents)
    const { error: delErr } = await supabase
      .from('chapters')
      .delete()
      .eq('plan_id', planId);
    if (delErr) throw new Error(delErr.message);
  } else {
    const { data, error } = await supabase
      .from('plans')
      .insert(planPayload)
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    planId = data.id;
  }

  if (draft.chapters.length === 0) {
    return { planId, chapters: [] };
  }

  const chapterRows = draft.chapters.map((ch, idx) => ({
    plan_id: planId,
    title: ch.title.trim() || `Chapter ${idx + 1}`,
    topics: topicsToArray(ch.topics),
    hours: Number(ch.hours) || 0,
    importance: ch.importance,
    weakness: ch.weakness,
    position: idx,
  }));

  const { data: insertedChapters, error: chErr } = await supabase
    .from('chapters')
    .insert(chapterRows)
    .select('*')
    .order('position', { ascending: true });
  if (chErr) throw new Error(chErr.message);

  return {
    planId,
    chapters: (insertedChapters as DbChapterRow[]).map(mapChapterRow),
  };
}

export async function saveSchedule(
  planId: string,
  tasks: ScheduleTask[]
): Promise<ScheduleTask[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(planId)) throw new Error('Invalid plan ID.');

  const { error: delErr } = await supabase.from('tasks').delete().eq('plan_id', planId);
  if (delErr) throw new Error(delErr.message);

  if (tasks.length === 0) return [];

  const rows = tasks.map((t) => ({
    plan_id: planId,
    chapter_id: isUuid(t.chapterId) ? t.chapterId : null,
    day: t.day,
    start_min: t.startMin,
    duration_min: t.durationMin,
    title: t.title,
    topics: t.topics,
    kind: t.kind,
    status: t.status,
  }));

  const { data, error } = await supabase
    .from('tasks')
    .insert(rows)
    .select('*')
    .order('day', { ascending: true })
    .order('start_min', { ascending: true });
  if (error) throw new Error(error.message);

  return (data as DbTaskRow[]).map(mapTaskRow);
}

export async function replaceTasksAfterReplan(
  planId: string,
  tasks: ScheduleTask[]
): Promise<ScheduleTask[]> {
  return saveSchedule(planId, tasks);
}

export async function updateTaskStatus(
  taskId: string,
  status: TaskStatus
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!isUuid(taskId)) return;

  const { error } = await supabase
    .from('tasks')
    .update({ status })
    .eq('id', taskId);
  if (error) throw new Error(error.message);
}

export async function loadPlans(): Promise<SavedPlanSummary[]> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: planRows, error: pErr } = await supabase
    .from('plans')
    .select('*')
    .order('created_at', { ascending: false });
  if (pErr) throw new Error(pErr.message);

  const plans = (planRows ?? []) as DbPlanRow[];
  if (plans.length === 0) return [];

  const planIds = plans.map((p) => p.id);

  const [chaptersRes, tasksRes] = await Promise.all([
    supabase.from('chapters').select('plan_id, hours').in('plan_id', planIds),
    supabase.from('tasks').select('plan_id, kind, status, duration_min').in('plan_id', planIds),
  ]);

  if (chaptersRes.error) throw new Error(chaptersRes.error.message);
  if (tasksRes.error) throw new Error(tasksRes.error.message);

  const now = new Date();

  return plans.map((p) => {
    const { deadlineDate } = parseDeadlineIso(p.deadline_at);
    const daysLeft = computeDaysLeft(deadlineDate, now);
    const availableHours = round2(daysLeft * Number(p.hours_per_day));

    const chForPlan = (chaptersRes.data ?? []).filter((c) => c.plan_id === p.id);
    const neededHours = round2(
      chForPlan.reduce((sum, c) => sum + Number(c.hours || 0), 0)
    );

    const studyTasksForPlan = (tasksRes.data ?? []).filter(
      (t) => t.plan_id === p.id && (t.kind === 'study' || t.kind === 'skim')
    );
    const totalMin = studyTasksForPlan.reduce((sum, t) => sum + Number(t.duration_min || 0), 0);
    const doneMin = studyTasksForPlan
      .filter((t) => t.status === 'done')
      .reduce((sum, t) => sum + Number(t.duration_min || 0), 0);
    const percentDone = totalMin > 0 ? Math.round((doneMin / totalMin) * 100) : 0;

    return {
      id: p.id,
      title: p.name,
      dueLabel: `Due in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`,
      status: p.status,
      neededHours,
      availableHours,
      percentDone,
    };
  });
}

export async function loadPlan(planId: string): Promise<LoadedPlan> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const [planRes, chRes, taskRes] = await Promise.all([
    supabase.from('plans').select('*').eq('id', planId).single(),
    supabase
      .from('chapters')
      .select('*')
      .eq('plan_id', planId)
      .order('position', { ascending: true }),
    supabase
      .from('tasks')
      .select('*')
      .eq('plan_id', planId)
      .order('day', { ascending: true })
      .order('start_min', { ascending: true }),
  ]);

  if (planRes.error) throw new Error(planRes.error.message);
  if (chRes.error) throw new Error(chRes.error.message);
  if (taskRes.error) throw new Error(taskRes.error.message);

  const p = planRes.data as DbPlanRow;
  const { deadlineDate, deadlineTime } = parseDeadlineIso(p.deadline_at);
  const daysLeft = computeDaysLeft(deadlineDate, new Date());

  return {
    id: p.id,
    name: p.name,
    type: p.type,
    deadlineDate,
    deadlineTime,
    hoursPerDay: Number(p.hours_per_day),
    startTime: p.start_time || '09:00',
    daysLeft,
    status: p.status,
    chapters: ((chRes.data ?? []) as DbChapterRow[]).map(mapChapterRow),
    tasks: ((taskRes.data ?? []) as DbTaskRow[]).map(mapTaskRow),
  };
}

export async function deletePlan(planId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error } = await supabase.from('plans').delete().eq('id', planId);
  if (error) throw new Error(error.message);
}
