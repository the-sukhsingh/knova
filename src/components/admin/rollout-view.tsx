import { useState, type ReactNode } from "react";
import { Play } from "lucide-react";
import type { AdminPatchRow } from "#/lib/content-edits.functions";
import type { RolloutPolicy } from "#/lib/content-rollout";
import { PageHeader, STATUS_META, buttonClass, type PatchStatus } from "./shared";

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
      <PageHeader title="Rollout settings" description="How reader patches move from trial to everyone." />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-8 px-6 py-8">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-zinc-200 bg-zinc-200 sm:grid-cols-5">
            {(["submitted", "trial", "published", "paused", "rejected"] as PatchStatus[]).map((status) => (
              <div key={status} className="bg-white px-4 py-3">
                <div className="flex items-center gap-1.5 text-[11.5px] text-zinc-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[status].dot}`} aria-hidden="true" />
                  {STATUS_META[status].label}
                </div>
                <div className="mt-1 text-[18px] font-semibold tabular-nums text-zinc-900">{counts[status] ?? 0}</div>
              </div>
            ))}
          </div>

          <Group title="Automation">
            <SettingRow
              label="Autonomous mode"
              description="New patches enter trial automatically, then scale up on positive feedback or pause on poor ratings."
            >
              <Switch checked={autonomous} disabled={busy !== null} onChange={() => void toggle()} label="Autonomous mode" />
            </SettingRow>
            <SettingRow
              label="Run rollout cycle"
              description={
                lastRun
                  ? `Last run ${lastRun.at.toLocaleTimeString()}: ${lastRun.summary.auto_trialed_count} trialed, ${lastRun.summary.promoted_count} promoted, ${lastRun.summary.paused_count} paused.`
                  : "Apply the policy to every live patch now instead of waiting for the next vote."
              }
            >
              <button type="button" disabled={busy !== null} onClick={() => void run()} className={buttonClass.secondary}>
                <Play size={12} aria-hidden="true" /> {busy === "cycle" ? "Running…" : "Run now"}
              </button>
            </SettingRow>
          </Group>

          <Group title="Policy" note="Read from the community_edit_policy flag in Flagsmith.">
            <SettingRow label="Minimum helpful rating" description="Share of Yes votes a patch needs to keep scaling.">
              <Value>{flags ? `${Math.round(flags.policy.minimumHelpful * 100)}%` : "—"}</Value>
            </SettingRow>
            <SettingRow label="Minimum votes" description="Votes required before the policy promotes or pauses a patch.">
              <Value>{flags?.policy.minimumVotes ?? "—"}</Value>
            </SettingRow>
            <SettingRow label="Maximum audience" description="Largest share of readers a trial patch can reach.">
              <Value>{flags ? `${flags.policy.maxPercent}%` : "—"}</Value>
            </SettingRow>
          </Group>

          <Group title="Flagsmith">
            <SettingRow label="Connection" description="Server-side SDK used to evaluate flags.">
              <Status on={Boolean(flags?.flagsmithConfigured)} onLabel="Connected" offLabel="Local fallback" />
            </SettingRow>
            <SettingRow label="community_edit_submission" description="Lets readers submit patches.">
              <Status on={Boolean(flags?.submissions)} />
            </SettingRow>
            <SettingRow label="community_edit_rollout" description="Serves trial and published patches to readers.">
              <Status on={Boolean(flags?.rollout)} />
            </SettingRow>
          </Group>
        </div>
      </div>
    </div>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline gap-2">
        <h2 className="text-[13px] font-medium text-zinc-900">{title}</h2>
        {note && <p className="text-[12px] text-zinc-400">{note}</p>}
      </div>
      <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">{children}</div>
    </section>
  );
}

function SettingRow({ label, description, children }: { label: string; description: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-6 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-zinc-900">{label}</p>
        <p className="mt-0.5 text-[12.5px] text-zinc-500">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

const Value = ({ children }: { children: ReactNode }) => (
  <span className="text-[13px] tabular-nums text-zinc-900">{children}</span>
);

function Status({ on, onLabel = "Enabled", offLabel = "Disabled" }: { on: boolean; onLabel?: string; offLabel?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] text-zinc-700">
      <span className={`h-1.5 w-1.5 rounded-full ${on ? "bg-emerald-500" : "bg-zinc-300"}`} aria-hidden="true" />
      {on ? onLabel : offLabel}
    </span>
  );
}

function Switch({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-zinc-900" : "bg-zinc-200"}`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-150 ease-out ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`}
      />
    </button>
  );
}
