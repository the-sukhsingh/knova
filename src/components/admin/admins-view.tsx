import { useMemo, useState, type FormEvent } from "react";
import { Search, Trash2, UserPlus } from "lucide-react";
import type { AdminAccountRow } from "#/lib/content-edits.functions";
import { PageHeader, buttonClass, formatDate } from "./shared";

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
    if (!window.confirm(`Remove ${target} from admins? They lose access to this panel immediately.`)) return;
    setBusy(target);
    await onRemove(target);
    setBusy(null);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Admins" description="People who can review patches and change rollout settings." />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-8 px-6 py-8">
          <section className="space-y-3">
            <div>
              <h2 className="text-[13px] font-medium text-zinc-900">Invite an admin</h2>
              <p className="mt-0.5 text-[12.5px] text-zinc-500">
                They get access the next time they sign in with this Google account.
              </p>
            </div>
            <form onSubmit={add} className="flex gap-2">
              <label className="flex-1">
                <span className="sr-only">Email address</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teammate@example.com"
                  className="h-8 w-full rounded-md border border-zinc-200 px-2.5 text-[13px] outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5"
                />
              </label>
              <button type="submit" disabled={busy === "add"} className={`${buttonClass.primary} h-8`}>
                <UserPlus size={13} aria-hidden="true" /> {busy === "add" ? "Adding…" : "Add admin"}
              </button>
            </form>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-[13px] font-medium text-zinc-900">
                Members <span className="font-normal tabular-nums text-zinc-400">{admins.length}</span>
              </h2>
              {admins.length > 6 && (
                <label className="relative ml-auto flex items-center">
                  <span className="sr-only">Search admins</span>
                  <Search size={13} className="pointer-events-none absolute left-2 text-zinc-400" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search"
                    className="h-7 w-48 rounded-md border border-zinc-200 pl-7 pr-2 text-[12.5px] outline-none focus:border-zinc-400"
                  />
                </label>
              )}
            </div>
            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-lg border border-zinc-200">
              {filtered.map((admin) => (
                <li key={admin.email} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold uppercase text-zinc-600" aria-hidden="true">
                    {admin.email.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] text-zinc-900">{admin.email}</span>
                      {admin.email === currentEmail && <span className="text-[11.5px] text-zinc-400">You</span>}
                    </div>
                    <p className="truncate text-[11.5px] text-zinc-500">
                      {admin.is_top_admin ? "Owner" : admin.added_by ? `Added by ${admin.added_by}` : "Admin"} · {formatDate(admin.created_at)}
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${admin.is_top_admin ? "bg-zinc-900 text-white ring-zinc-900" : "bg-white text-zinc-600 ring-zinc-200"}`}>
                    {admin.is_top_admin ? "Owner" : "Admin"}
                  </span>
                  {!admin.is_top_admin && (
                    <button
                      type="button"
                      disabled={busy === admin.email}
                      onClick={() => void remove(admin.email)}
                      className={buttonClass.ghost}
                      aria-label={`Remove ${admin.email}`}
                      title="Remove"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </li>
              ))}
              {!filtered.length && <li className="px-4 py-6 text-center text-[12.5px] text-zinc-500">No admins match.</li>}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
