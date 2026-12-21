'use client';

/** Жамоа — рўйхат (ТЗ 7.3): филиал бўйича, рангли ҳолат билан. */
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Overview } from '@/lib/jamoa/types';
import { Face, Hero, Pill, pc } from '@/components/jamoa/shared';

export default function JamoaTeam({ data, onOpen }: { data: Overview; onOpen: (id: string) => void }) {
  const groups = [...data.branches.map((b) => ({ key: b.id, title: b.name, list: data.team.filter((e) => e.branchId === b.id) })), { key: 'all', title: 'Иккала филиалда', list: data.team.filter((e) => e.branchId === null) }];
  return (
    <div className="grid gap-5">
      <Hero sub="Исталган одамни босинг — унинг алоҳида саҳифаси очилади. Юқоридаги қидирувга исм ёзсангиз ҳам бўлади.">Жамоа</Hero>
      {groups.filter((g) => g.list.length).map((g) => (
        <Card key={g.key}>
          <CardHeader className="flex-row items-baseline justify-between"><CardTitle className="text-sm">{g.title}</CardTitle><span className="text-xs text-muted-foreground">{g.list.length} киши</span></CardHeader>
          <CardContent className="grid divide-y">
            {g.list.map((e) => (
              <button key={e.id} type="button" onClick={() => onOpen(e.id)} className="flex items-center gap-3 py-2.5 text-left hover:bg-muted/40">
                <Face name={e.fullName} color={e.color} />
                <span className="flex-1"><b>{e.fullName}</b>{e.isLeader && <Pill tone="n" className="ml-2">раҳбар</Pill>}<br /><span className="text-xs text-muted-foreground">{e.role}</span></span>
                <Pill tone={e.color}>{pc(e.pct)}</Pill>
              </button>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
