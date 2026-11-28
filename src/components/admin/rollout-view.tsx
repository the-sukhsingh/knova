import { useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import type { RolloutPolicy } from "#/lib/content-rollout";
import { cn } from "#/lib/utils";
import { PageHeader, STATUS_META, STATUS_ORDER, Section, SettingRow, Switch, buttonClass } from "./shared";

type Flags = {
  submissions: boolean;
  rollout: boolean;
  policy: RolloutPolicy;
  flagsmithConfigured?: boolean;
} | null;

export type CycleSummary = { auto_trialed_count: number; promoted_count: number; paused_count: number };

export function RolloutView({
  autonomous,
  flags,
  patches,
  onToggleAutonomous,
  onRunCycle,
}: {
  autonomous: boolean;
  flags: Flags;
  patches: AdminPatchRow[];
  onToggleAutonomous: (enabled: boolean) => Promise<void>;
  onRunCycle: () => Promise<CycleSummary | null>;
}) {
  const [busy, setBusy] = useState<"toggle" | "cycle" | null>(null);
  const [lastRun, setLastRun] = useState<{ at: Date; summary: CycleSummary } | null>(null);

  const counts = patches.reduce<Record<string, number>>((acc, patch) => {
    acc[patch.status] = (acc[patch.status] ?? 0) + 1;
    return acc;
  }, {});
  const manual = patches.filter((patch) => patch.status === "trial" && patch.audienceOverride !== null).length;

  async function toggle() {
    setBusy("toggle");
    await onToggleAutonomous(!autonomous);
    setBusy(null);
  }

  async function run() {
    setBusy("cycle");
    const summary = await onRunCycle();
    if (summary) setLastRun({ at: new Date(), summary });
    setBusy(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Rollout settings" />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-[44rem] space-y-12 px-6 py-10">
          <div className="space-y-2">
            <h1 className="text-[1.5rem] font-semibold leading-[1.2] tracking-[-0.015em] text-zinc-900">Rollout</h1>
            <p className="max-w-[60ch] text-pretty text-[0.875rem] leading-[1.55] text-zinc-500">
              Reader patches start with a small audience and grow as readers vote them clearer. These settings control how that happens.
            </p>
          </div>

          <Section title="Overview" description="Where every patch currently sits.">
            <dl className="flex flex-wrap gap-x-10 gap-y-5">
              {STATUS_ORDER.map((status) => (
                <div key={status} className="space-y-1">
                  <dt className="flex items-center gap-1.5 text-[0.75rem] text-zinc-500">
                    <span className={cn("size-1.5 rounded-full", STATUS_META[status].dot)} aria-hidden="true" />
                    {STATUS_META[status].label}
                  </dt>
                  <dd className="text-[1.375rem] font-semibold leading-[1.2] tabular-nums tracking-[-0.01em] text-zinc-900">
                    {(counts[status] ?? 0).toLocaleString()}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title="Automation" description="Let feedback move patches through the pipeline without an admin.">
            <div>
              <SettingRow
                label="Autonomous mode"
                description="New patches enter trial on submission. The policy below then promotes them to everyone or pauses them."
              >
                <Switch checked={autonomous} disabled={busy !== null} onChange={() => void toggle()} label="Autonomous mode" />
              </SettingRow>
              <SettingRow
                label="Run a rollout cycle"
                description={
                  lastRun ? (
                    <>
                      Last run at <span className="tabular-nums">{lastRun.at.toLocaleTimeString()}</span>:{" "}
                      <span className="tabular-nums">{lastRun.summary.auto_trialed_count}</span> trialed,{" "}
                      <span className="tabular-nums">{lastRun.summary.promoted_count}</span> promoted,{" "}
                      <span className="tabular-nums">{lastRun.summary.paused_count}</span> paused.
                    </>
                  ) : (
                    "Apply the policy to every live patch now instead of waiting for the next vote."
                  )
                }
              >
                <button type="button" disabled={busy !== null} onClick={() => void run()} className={buttonClass.secondary}>
                  <Play size={13} strokeWidth={1.75} aria-hidden="true" /> {busy === "cycle" ? "Running…" : "Run now"}
                </button>
              </SettingRow>
              <SettingRow
                label="Manual audiences"
                description="Trial patches whose audience an admin pinned from the patch panel. The policy doesn't change these."
              >
                <span className="text-[0.8125rem] tabular-nums text-zinc-900">{manual}</span>
              </SettingRow>
            </div>
          </Section>

          <Section title="Policy" description="Thresholds come from the community_edit_policy flag in Flagsmith. Change them there.">
            <div>
              <SettingRow label="Minimum helpful rating" description="Share of “clearer” votes a patch needs to keep growing.">
                <Value>{flags ? `${Math.round(flags.policy.minimumHelpful * 100)}%` : "—"}</Value>
              </SettingRow>
              <SettingRow label="Minimum votes" description="Votes needed before the policy promotes or pauses a patch.">
                <Value>{flags?.policy.minimumVotes ?? "—"}</Value>
              </SettingRow>
              <SettingRow label="Maximum audience" description="Largest share of readers an automatic trial can reach.">
                <Value>{flags ? `${flags.policy.maxPercent}%` : "—"}</Value>
              </SettingRow>
            </div>
          </Section>

          <Section title="Flagsmith" description="Feature flags that gate the whole community editing system.">
            <div>
              <SettingRow label="Connection" description="Server-side SDK used to evaluate flags.">
                <Status on={Boolean(flags?.flagsmithConfigured)} onLabel="Connected" offLabel="Local fallback" />
              </SettingRow>
              <SettingRow label={<code className="font-mono text-[0.8125rem]">community_edit_submission</code>} description="Readers can submit patches.">
                <Status on={Boolean(flags?.submissions)} />
              </SettingRow>
              <SettingRow label={<code className="font-mono text-[0.8125rem]">community_edit_rollout</code>} description="Trial and published patches are served to readers.">
                <Status on={Boolean(flags?.rollout)} />
              </SettingRow>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

const Value = ({ children }: { children: ReactNode }) => (
  <span className="text-[0.8125rem] font-medium tabular-nums text-zinc-900">{children}</span>
);

function Status({ on, onLabel = "On", offLabel = "Off" }: { on: boolean; onLabel?: string; offLabel?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[0.75rem] font-medium", on ? "bg-emerald-50 text-emerald-800" : "bg-zinc-100 text-zinc-600")}>
      <span className={cn("size-1.5 rounded-full", on ? "bg-emerald-500" : "bg-zinc-400")} aria-hidden="true" />
      {on ? onLabel : offLabel}
    </span>
  );
}
