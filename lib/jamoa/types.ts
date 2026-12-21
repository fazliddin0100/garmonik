/** Жамоа — мижоз ва сервер ўртасидаги умумий турлар. */
import type { DayColor, DecisionAction, LiveStatus, Recommendation, TaskStatus } from '@/lib/jamoa/rules';

export type Scope = 'ALL' | 'BRANCH' | 'TEAM' | 'SELF';

export type Branch = { id: string; name: string; beds: number; deputyId: string | null };

export type Employee = {
  id: string;
  key: string | null;
  fullName: string;
  role: string;
  branchId: string | null;
  managerId: string | null;
  isDirector: boolean;
  isLeader: boolean;
  scope: Scope;
  personalLine: boolean;
  commandCats: string[];
  telegramLinked: boolean;
  inviteCode: string | null;
  active: boolean;
  sort: number;
};

export type Task = {
  id: string;
  employeeId: string;
  kind: 'PLAN' | 'ADHOC';
  planItemId: string | null;
  date: string;
  dueDate: string;
  dueTime: string;
  title: string;
  metricLabel: string | null;
  critical: boolean;
  line: 'WORK' | 'PERSONAL';
  status: TaskStatus;
  value: string | null;
  comment: string | null;
  live: LiveStatus;
};

export type PlanItem = {
  id: string;
  employeeId: string;
  title: string;
  time: string;
  freq: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  weekday: number | null;
  monthday: number | null;
  metricLabel: string | null;
  critical: boolean;
  active: boolean;
  sort: number;
};

export type DailyReport = {
  employeeId: string;
  date: string;
  submittedAt: string | null;
  numbers: Record<string, string>;
  win: string | null;
  problem: string | null;
  note: string | null;
  morningTop3: string[];
};

export type Question = {
  id: string;
  toId: string;
  fromId: string | null;
  kind: 'QUESTION' | 'TASK';
  text: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  taskId: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
};

export type RecurringQuestion = { id: string; employeeId: string; text: string; time: string; active: boolean };

export type Issue = {
  id: string;
  branchId: string | null;
  raisedById: string | null;
  ownerId: string | null;
  taskId: string | null;
  title: string;
  severity: number;
  source: string;
  dueAt: string;
  status: 'OPEN' | 'ESCALATED' | 'SNOOZED' | 'RESOLVED';
  snoozedUntil: string | null;
  directorAction: string | null;
  createdAt: string;
};

export type Kpi = {
  id: string;
  employeeId: string;
  name: string;
  unit: string;
  target: number | null;
  higherIsBetter: boolean;
  period: 'DAY' | 'WEEK' | 'MONTH';
  sort: number;
  last?: { date: string; value: number | null; raw: string | null } | null;
};

export type DayCell = { date: string; color: DayColor; pct: number | null; submitted: boolean; late: boolean };

export type Decision = {
  issueId: string;
  taskId: string | null;
  employee: { id: string; fullName: string; branchId: string | null };
  severity: number;
  what: string;
  advice: string;
  action: DecisionAction;
  actionLabel: string;
  away: boolean;
};

export type Promise_ = { id: string; employee: { id: string; fullName: string }; text: string; when: string; late: boolean; source: string };

export type TeamFace = { id: string; fullName: string; role: string; branchId: string | null; color: DayColor; pct: number | null; isLeader: boolean };

export type Settings = {
  workdays: number[];
  reportDeadline: string;
  leaderReportDeadline: string;
  lateAfterMin: number;
  quietFrom: string;
  quietTo: string;
  slaSeriousHours: number;
  slaNormalHours: number;
  focusSchedule: Record<number, string>;
};

export type Overview = {
  today: string;
  nowHM: string;
  focus: string;
  other: string;
  focusOverride: boolean;
  branches: Branch[];
  decisions: Decision[];
  awayCount: number;
  awayDeputy: string | null;
  /** Фокус филиал ўринбосари (фокус алмашганда «...ни X юритади» учун) */
  focusDeputy: string | null;
  verdicts: Record<string, { level: 'g' | 'y' | 'r'; word: string; line: string }>;
  team: TeamFace[];
  doneCount: number;
  allCount: number;
  promises: Promise_[];
  feed: { id: string; at: string; label: string; undoable: boolean }[];
  hourly: { employee: { id: string; fullName: string; branchId: string | null }; cells: { hour: number; status: LiveStatus | 'none'; titles: string[] }[]; pct: number | null; color: DayColor }[];
  summary: string | null;
};

export type Command = { key: string; category: string; categoryName: string; kind: 'question' | 'task'; text: string; params: string[] };

export type Suggestion = { kind: 'question' | 'task'; text: string };

export type PersonPage = {
  employee: Employee;
  manager: { id: string; fullName: string } | null;
  branch: Branch | null;
  todayPct: number | null;
  todayColor: DayColor;
  weekAvg: number | null;
  note: string;
  today: Task[];
  openAdhoc: Task[];
  week: { date: string; color: DayColor; pct: number | null; done: number; total: number; bad: string[] }[];
  reports: { date: string; report: DailyReport | null; items: string[]; late: boolean }[];
  plan: PlanItem[];
  recurring: RecurringQuestion[];
  questions: Question[];
  suggestions: Suggestion[];
  commands: Command[];
  kpis: Kpi[];
  team: TeamFace[];
};

export type LeaderCard = {
  employee: Employee;
  branch: Branch | null;
  kpis: Kpi[];
  openIssues: number;
  overdueIssues: number;
  weekAvg: number | null;
  recommendation: Recommendation;
  ladder: ('green' | 'yellow' | 'red')[];
  teamSize: number;
};

export type WeekRow = {
  employee: { id: string; fullName: string; role: string; branchId: string | null; isLeader: boolean };
  days: DayCell[];
  avg: number | null;
  red: number;
  bonus: boolean;
  control: boolean;
  recommendation: Recommendation;
  decision: string | null;
  approved: boolean;
  selfAssessment: number | null;
  nextWeekPlan: string | null;
};

export type WeekPage = { weekStart: string; weekEnd: string; rows: WeekRow[]; summary: string | null };
