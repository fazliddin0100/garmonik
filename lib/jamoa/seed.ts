import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as repo from '@/lib/jamoa/repository';
import type { Employee, Kpi } from '@/lib/jamoa/types';

/** Бошланғич маълумот (03-malumotlar): 2 филиал, 18 ходим, 59 режа банди, 24 KPI. Жадвал бўш бўлсагина юкланади (force бўлмаса). */
type XFile = {
  filiallar: { id: string; name: string; beds: number; deputy: string }[];
  xodimlar: { key: string; fullName: string; role: string; branch: string | null; manager: string | null; isDirector: boolean; isLeader: boolean; scope: Employee['scope']; personalLine: boolean; commandCats: string[]; sort: number }[];
};
type RFile = { rejalar: { employee: string; title: string; time: string; freq: 'DAILY' | 'WEEKLY' | 'MONTHLY'; weekday: number | null; monthday: number | null; metricLabel: string | null; critical: boolean; sort: number }[] };
type KFile = { kpi: { employee: string; name: string; unit: string; period: Kpi['period']; higherIsBetter: boolean; target: number | null; sort: number }[] };

const read = <T,>(name: string): T => JSON.parse(readFileSync(join(process.cwd(), 'lib', 'jamoa', 'data', name), 'utf8')) as T;

export async function seedJamoa(opts: { force?: boolean } = {}): Promise<{ skipped: boolean; employees: number; plans: number; kpis: number }> {
  return repo.onJamoaDb(async () => {
    if (!opts.force && (await repo.countEmployees()) > 0) return { skipped: true, employees: 0, plans: 0, kpis: 0 };
    const x = read<XFile>('xodimlar.json');
    const r = read<RFile>('rejalar.json');
    const k = read<KFile>('rahbarlar-kpi.json');
    for (const [i, b] of x.filiallar.entries()) await repo.upsertBranch({ id: b.id, name: b.name, beds: b.beds, deputyId: null, sort: i });
    const byKey = new Map<string, Employee>();
    for (const e of x.xodimlar) {
      const existing = await repo.getEmployeeByKey(e.key);
      const emp = existing
        ? (await repo.updateEmployee(existing.id, { fullName: e.fullName, role: e.role, branchId: e.branch, isLeader: e.isLeader, scope: e.scope, personalLine: e.personalLine, commandCats: e.commandCats, sort: e.sort, active: true }))!
        : await repo.createEmployee({ key: e.key, fullName: e.fullName, role: e.role, branchId: e.branch, isDirector: e.isDirector, isLeader: e.isLeader, scope: e.scope, personalLine: e.personalLine, commandCats: e.commandCats, sort: e.sort });
      byKey.set(e.key, emp);
    }
    for (const e of x.xodimlar) if (e.manager && byKey.get(e.manager)) await repo.updateEmployee(byKey.get(e.key)!.id, { managerId: byKey.get(e.manager)!.id });
    for (const [i, b] of x.filiallar.entries()) await repo.upsertBranch({ id: b.id, name: b.name, beds: b.beds, deputyId: byKey.get(b.deputy)?.id ?? null, sort: i });
    let plans = 0;
    for (const p of r.rejalar) {
      const emp = byKey.get(p.employee);
      if (!emp) continue;
      const have = await repo.listPlanItems(emp.id);
      if (have.some((h) => h.title === p.title && h.time === p.time)) continue;
      await repo.createPlanItem({ employeeId: emp.id, title: p.title, time: p.time, freq: p.freq, weekday: p.weekday, monthday: p.monthday, metricLabel: p.metricLabel, critical: p.critical, sort: p.sort });
      plans++;
    }
    let kpis = 0;
    for (const q of k.kpi) {
      const emp = byKey.get(q.employee);
      if (!emp) continue;
      const have = await repo.listKpis(emp.id);
      if (have.some((h) => h.name === q.name)) continue;
      await repo.createKpi({ employeeId: emp.id, name: q.name, unit: q.unit, target: q.target, higherIsBetter: q.higherIsBetter, period: q.period, sort: q.sort });
      kpis++;
    }
    await repo.logAction({ actor: 'seed', action: 'seed', entity: 'all', label: '' });
    return { skipped: false, employees: byKey.size, plans, kpis };
  });
}
