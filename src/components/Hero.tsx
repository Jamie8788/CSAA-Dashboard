type Props = {
  totalCommunities: number;
  totalOrgs: number;
  grandPop: number;
  filtered: number;
  total: number;
};

export function Hero({ totalCommunities, totalOrgs, grandPop, filtered, total }: Props) {
  return (
    <header className="border-b border-ink/10 bg-paper2/40">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-ink2">
              <span className="rounded-full bg-ink px-2.5 py-1 text-paper">Mino Bimaadiziwin</span>
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-accent" />
              <span>Living atlas · {new Date().toLocaleDateString('en-CA', { month: 'short', year: 'numeric' })}</span>
            </div>
            <h1 className="serif mt-4 text-5xl font-medium leading-tight tracking-tight md:text-6xl">
              A living atlas of <span className="italic text-accent">community care</span>.
            </h1>
            <p className="mt-3 max-w-2xl text-base text-ink2">
              Find physical, mental, spiritual and emotional health programming across {totalCommunities}+ First Nations and {totalOrgs} partner organizations.
            </p>
          </div>
          <div className="flex gap-6 md:gap-8">
            <Stat label="Communities" value={totalCommunities} accent />
            <Stat label="Partners" value={totalOrgs} />
            <Stat label="People" value={`${Math.round(grandPop / 1000)}k`} />
          </div>
        </div>
        <div className="mono mt-6 text-[11px] uppercase tracking-wider text-ink3">
          Showing {filtered} of {total} records
        </div>
      </div>
    </header>
  );
}

function Stat({ label, value, accent }: { label: string; value: number | string; accent?: boolean }) {
  return (
    <div>
      <div className={`serif text-4xl font-medium leading-none ${accent ? 'text-accent' : ''}`}>{value}</div>
      <div className="mono mt-1 text-[10px] uppercase tracking-wider text-ink2">{label}</div>
    </div>
  );
}
