"use client";

import RoleAwareUserMenu from "@/components/auth/RoleAwareUserMenu";
import GlobalSearch from "@/components/GlobalSearch";

type TopBarProps = {
  title: string;
};

export default function TopBar({ title }: TopBarProps) {
  const isTaminot =
    title.toLowerCase().includes("ta'minot") ||
    title.toLowerCase().includes('taminot');

  return (
    <div className="h-14 shrink-0 border-b border-slate-200/70 bg-white/85 shadow-[0_4px_24px_rgba(15,23,42,0.03)] backdrop-blur-xl supports-backdrop-filter:bg-white/70 md:h-20">
      <div className="flex h-full min-w-0 items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4 md:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50/90 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-500/20 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Tizim faol
            </span>
            <p className="truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              {isTaminot ? 'Xodim kabineti' : 'Garmonik Medical · Markaz'}
            </p>
          </div>
          <h1 className="mt-0.5 truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg md:mt-1 md:text-2xl">
            {title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <GlobalSearch />
          <RoleAwareUserMenu />
        </div>
      </div>
    </div>
  );
}
