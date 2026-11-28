import { useMemo, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, Rocket } from "lucide-react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import { cn } from "#/lib/utils";
import { PageHeader, Section, buttonClass, formatDate } from "./shared";

type Totals = { exposures: number; conversions: number; needsHelp: number; feedback: number };
export type Experiment = {
  key: string;
  name: string;
  hypothesis: string;
  chapterSlug: string;
  metric: string;
  secondaryMetric: string;
  split: Record<string, number>;
  variants: Array<{ key: string; label: string; control: boolean }>;
  status: "running" | "concluded";
  readers: number;
  totals: Record<string, Totals>;
  winProbability: number;
  timeline: Array<{ at: string; original: number; reader_rewrite: number; exposures: number }>;
  patchId: string;
  simulated: boolean;
  window: { start: string; end: string };
};

const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;

export function ExperimentsView({
  experiment,
  patches,
  busy,
  onShip,
}: {
  experiment: Experiment | null;
  patches: AdminPatchRow[];
  busy: boolean;
  onShip: (patch: AdminPatchRow) => Promise<void>;
}) {
  if (!experiment)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader title="Experiments" />
        <div className="mx-auto max-w-[44rem] px-6 py-10 text-[0.875rem] leading-[1.6] text-zinc-500">
          Live experiment results are read in the Flagsmith dashboard. Run the dev server with{" "}
          <code className="font-mono text-[0.8125rem]">KNOVA_SIMULATION=1</code> to see the simulated run here.
        </div>
      </div>
    );

  const patch = patches.find((p) => p.id === experiment.patchId) ?? null;
  const shipped = patch?.status === "published";
  const control = experiment.variants.find((v) => v.control)!;
  const treatment = experiment.variants.find((v) => !v.control)!;
  const rate = (key: string) => experiment.totals[key].conversions / experiment.totals[key].exposures;
  const lift = rate(treatment.key) / rate(control.key) - 1;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Experiments">
        {experiment.simulated && (
          <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-amber-50 px-2.5 text-[0.75rem] font-medium text-amber-800">
            <span className="size-1.5 rounded-full bg-amber-500" aria-hidden="true" /> Simulated traffic
          </span>
        )}
      </PageHeader>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-[60rem] space-y-12 px-6 py-10">
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[0.75rem] text-zinc-500">
              <span
                className={cn(
                  "inline-flex h-5 items-center gap-1.5 rounded-full px-2 font-medium",
                  shipped ? "bg-emerald-50 text-emerald-800" : "bg-sky-50 text-sky-800",
                )}
              >
                <span className={cn("size-1.5 rounded-full", shipped ? "bg-emerald-500" : "bg-sky-500")} aria-hidden="true" />
                {shipped ? "Winner rolled out" : "Running"}
              </span>
              <code className="font-mono">{experiment.key}</code>
              <span aria-hidden="true">·</span>
              <span suppressHydrationWarning>
                {formatDate(experiment.window.start)} – {formatDate(experiment.window.end)}
              </span>
            </div>
            <h1 className="max-w-[28ch] text-balance font-serif text-[2.25rem] font-normal leading-[1.1] tracking-[-0.015em] text-zinc-900">
              {experiment.name}
            </h1>
            <p className="max-w-[62ch] text-pretty text-[0.9375rem] leading-[1.6] text-zinc-600">{experiment.hypothesis}</p>
          </header>

          <Section title="Setup">
            <dl className="grid gap-x-10 gap-y-4 text-[0.8125rem] sm:grid-cols-2 lg:grid-cols-4">
              <Fact label="Flag">Multivariate · <code className="font-mono">{experiment.key}</code></Fact>
              <Fact label="Split">
                {experiment.variants.map((v) => `${experiment.split[v.key]}% ${v.label.toLowerCase()}`).join(" · ")}
              </Fact>
              <Fact label="Metric"><code className="font-mono">{experiment.metric}</code> on the first quick check</Fact>
              <Fact label="Chapter">
                <Link to="/lessons/$slug" params={{ slug: experiment.chapterSlug }} target="_blank" className="inline-flex items-center gap-1 text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">
                  8085 architecture <ArrowUpRight size={12} strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </Fact>
            </dl>
          </Section>

          <Section title="Results" description={`${experiment.readers.toLocaleString()} readers so far. Pass rate is the share of readers who answered the quick check correctly.`}>
            <div className="overflow-hidden rounded-2xl bg-paper shadow-[0_0_0_1px_rgb(32_40_32/0.07)]">
              <table className="w-full text-left text-[0.8125rem]">
                <thead className="text-[0.75rem] text-zinc-500">
                  <tr className="border-b border-zinc-100">
                    <th className="px-5 py-3 font-normal">Version</th>
                    <th className="px-5 py-3 text-right font-normal">Readers</th>
                    <th className="px-5 py-3 text-right font-normal">Passed</th>
                    <th className="px-5 py-3 text-right font-normal">Pass rate</th>
                    <th className="px-5 py-3 text-right font-normal">Chance to win</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {[control, treatment].map((v) => {
                    const t = experiment.totals[v.key];
                    const win = v.control ? 1 - experiment.winProbability : experiment.winProbability;
                    return (
                      <tr key={v.key} className="border-b border-zinc-100 last:border-0">
                        <td className="px-5 py-4">
                          <span className="flex items-center gap-2.5">
                            <span className={cn("size-2 rounded-full", v.control ? "bg-zinc-400" : "bg-moss")} aria-hidden="true" />
                            <span className="text-zinc-900">{v.label}</span>
                            {v.control && <span className="text-[0.75rem] text-zinc-400">control</span>}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right text-zinc-700">{t.exposures.toLocaleString()}</td>
                        <td className="px-5 py-4 text-right text-zinc-700">{t.conversions.toLocaleString()}</td>
                        <td className="px-5 py-4 text-right text-[1rem] text-zinc-900">{pct(t.conversions / t.exposures)}</td>
                        <td className="px-5 py-4 text-right">
                          <span className={cn("text-[1rem]", !v.control && win > 0.95 ? "text-moss" : "text-zinc-500")}>{pct(win, 0)}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[0.8125rem] text-zinc-600">
              The rewrite lifts the pass rate by <strong className="font-medium text-zinc-900">{pct(lift)}</strong> relative to the original (
              {pct(rate(control.key))} → {pct(rate(treatment.key))}). Secondary metric <code className="font-mono">{experiment.secondaryMetric}</code>:{" "}
              {pct(experiment.totals[control.key].feedback / experiment.totals[control.key].exposures)} →{" "}
              {pct(experiment.totals[treatment.key].feedback / experiment.totals[treatment.key].exposures)}.
            </p>
            <RateChart timeline={experiment.timeline} />
          </Section>

          <Section
            title="Decision"
            description="Shipping the winner publishes the rewrite through the same flag, so every reader sees it. You can pause it later from the patch."
          >
            <div className="flex flex-wrap items-center gap-3">
              {shipped ? (
                <span className="inline-flex items-center gap-2 text-[0.875rem] text-emerald-800">
                  <Check size={15} strokeWidth={2} aria-hidden="true" /> The rewrite is live for every reader.
                </span>
              ) : (
                <button type="button" disabled={!patch || busy || experiment.winProbability < 0.95} onClick={() => patch && void onShip(patch)} className={buttonClass.primary}>
                  <Rocket size={14} strokeWidth={1.75} aria-hidden="true" /> {busy ? "Rolling out…" : "Roll out the rewrite to everyone"}
                </button>
              )}
              {!shipped && experiment.winProbability < 0.95 && (
                <span className="text-[0.8125rem] text-zinc-500">Wait for a 95% chance to win before shipping.</span>
              )}
            </div>
          </Section>

          {experiment.simulated && (
            <p className="border-t border-zinc-200 pt-6 text-[0.75rem] leading-[1.6] text-zinc-500">
              Readers here are simulated by <code className="font-mono">scripts/simulate-traffic.mjs</code> (seeded), which the hackathon rules allow.
              Each reader is bucketed into a version, then answers the quick check. Add <code className="font-mono">--send</code> with a server-side
              environment key to replay the same readers into Flagsmith.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-[0.75rem] text-zinc-500">{label}</dt>
      <dd className="text-zinc-900">{children}</dd>
    </div>
  );
}

function RateChart({ timeline }: { timeline: Experiment["timeline"] }) {
  const W = 880, H = 220, P = { l: 44, r: 16, t: 12, b: 28 };
  const { min, max, path } = useMemo(() => {
    const values = timeline.flatMap((p) => [p.original, p.reader_rewrite]).filter((v) => v > 0);
    const min = Math.floor(Math.min(...values) * 20) / 20;
    const max = Math.ceil(Math.max(...values) * 20) / 20;
    const x = (i: number) => P.l + (i / Math.max(1, timeline.length - 1)) * (W - P.l - P.r);
    const y = (v: number) => P.t + (1 - (v - min) / (max - min || 1)) * (H - P.t - P.b);
    const path = (key: "original" | "reader_rewrite") =>
      timeline.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
    return { min, max, path };
  }, [timeline]);
  const ticks = [min, (min + max) / 2, max];
  return (
    <figure className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Cumulative pass rate over time for each version">
        {ticks.map((v) => {
          const y = P.t + (1 - (v - min) / (max - min || 1)) * (H - P.t - P.b);
          return (
            <g key={v}>
              <line x1={P.l} x2={W - P.r} y1={y} y2={y} stroke="#dbe0d6" strokeDasharray="2 4" />
              <text x={P.l - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#7a8577">{Math.round(v * 100)}%</text>
            </g>
          );
        })}
        {["Day 1", "Day 2", "Day 3"].map((d, i) => (
          <text key={d} x={P.l + ((i + 0.5) / 3) * (W - P.l - P.r)} y={H - 6} textAnchor="middle" fontSize="11" fill="#7a8577">{d}</text>
        ))}
        <path d={path("original")} fill="none" stroke="#a7b0a2" strokeWidth="2" strokeLinejoin="round" />
        <path d={path("reader_rewrite")} fill="none" stroke="#365b42" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <figcaption className="flex gap-5 text-[0.75rem] text-zinc-500">
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full bg-zinc-400" />Original</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full bg-moss" />Reader rewrite</span>
        <span>Cumulative pass rate, every 6 hours</span>
      </figcaption>
    </figure>
  );
}
