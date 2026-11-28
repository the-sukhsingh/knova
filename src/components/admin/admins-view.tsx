import { useMemo, useState, type FormEvent } from "react";
import { Search, Trash2, UserPlus } from "lucide-react";
import type { AdminAccountRow } from "#/lib/content-edits.functions";
import { cn } from "#/lib/utils";
import { PageHeader, Section, buttonClass, formatDate, inputClass } from "./shared";

export function AdminsView({
  admins,
  currentEmail,
  onAdd,
  onRemove,
}: {
  admins: AdminAccountRow[];
  currentEmail: string | null;
  onAdd: (email: string) => Promise<boolean>;
  onRemove: (email: string) => Promise<boolean>;
}) {
  const [email, setEmail] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? admins.filter((admin) => admin.email.includes(q) || admin.added_by?.includes(q)) : admins;
  }, [admins, query]);

  async function add(event: FormEvent) {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value) return;
    setBusy("add");
    if (await onAdd(value)) setEmail("");
    setBusy(null);
  }

  async function remove(target: string) {
    if (!window.confirm(`Remove ${target}? They lose access to the admin panel right away.`)) return;
    setBusy(target);
    await onRemove(target);
    setBusy(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Admins" />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-[44rem] space-y-12 px-6 py-10">
          <div className="space-y-2">
            <h1 className="text-[1.5rem] font-semibold leading-[1.2] tracking-[-0.015em] text-zinc-900">Admins</h1>
            <p className="max-w-[60ch] text-pretty text-[0.875rem] leading-[1.55] text-zinc-500">
              Admins review reader patches, set rollout audiences and change these settings.
            </p>
          </div>

          <Section title="Invite" description="They get access the next time they sign in with this Google account.">
            <form onSubmit={add} className="flex gap-2">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Email address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@example.com"
                  className={cn(inputClass, "h-9 w-full px-4")}
                />
              </label>
              <button type="submit" disabled={busy === "add"} className={cn(buttonClass.primary, "h-9 px-4")}>
                <UserPlus size={14} strokeWidth={1.75} aria-hidden="true" /> {busy === "add" ? "Adding…" : "Add admin"}
              </button>
            </form>
          </Section>

          <Section title="Members" description={`${admins.length} ${admins.length === 1 ? "person has" : "people have"} admin access.`}>
            {admins.length > 6 && (
              <label className="relative flex items-center">
                <span className="sr-only">Search admins</span>
                <Search size={14} strokeWidth={1.75} className="pointer-events-none absolute left-3 text-zinc-400" aria-hidden="true" />
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search members" className={cn(inputClass, "w-full pl-8")} />
              </label>
            )}
            <ul className="-mx-3">
              {filtered.map((admin) => (
                <li key={admin.email} className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-100 hover:bg-zinc-50">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[0.75rem] font-semibold uppercase text-zinc-600" aria-hidden="true">
                    {admin.email.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[0.8125rem] text-zinc-900">
                      <span className="truncate">{admin.email}</span>
                      {admin.email === currentEmail && <span className="shrink-0 text-zinc-400">You</span>}
                    </p>
                    <p className="truncate text-[0.75rem] text-zinc-500">
                      {admin.is_top_admin ? "Owner" : admin.added_by ? `Added by ${admin.added_by}` : "Admin"} · <span suppressHydrationWarning>{formatDate(admin.created_at)}</span>
                    </p>
                  </div>
                  <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-[0.75rem] font-medium", admin.is_top_admin ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600")}>
                    {admin.is_top_admin ? "Owner" : "Admin"}
                  </span>
                  {!admin.is_top_admin && (
                    <button
                      type="button"
                      disabled={busy === admin.email}
                      onClick={() => void remove(admin.email)}
                      className={cn(buttonClass.icon, "text-zinc-400 hover:bg-rose-50 hover:text-rose-700")}
                      aria-label={`Remove ${admin.email}`}
                      title="Remove"
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  )}
                </li>
              ))}
              {!filtered.length && <li className="px-3 py-6 text-center text-[0.8125rem] text-zinc-500">No members match.</li>}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
