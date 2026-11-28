import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { FileDiff, FlaskConical, Gauge, LogOut, PanelLeftClose, PanelLeftOpen, UsersRound } from "lucide-react";
import { cn } from "#/lib/utils";
import { KnovaMark } from "#/components/site-header";

export type AdminViewId = "patches" | "experiments" | "admins" | "rollout";

const STORAGE_KEY = "admin-sidebar-collapsed";

/**
 * Collapse state with one rule from the motion guidelines: clicking animates,
 * the keyboard shortcut and the restored preference on load do not.
 */
export function useSidebarCollapse() {
  const [collapsed, setCollapsed] = useState(false);
  const [instant, setInstant] = useState(true);
  const frame = useRef(0);
  const current = useRef(false);

  const apply = useCallback((next: boolean, animate: boolean) => {
    cancelAnimationFrame(frame.current);
    setInstant(!animate);
    current.current = next;
    setCollapsed(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {}
    if (!animate) frame.current = requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
  }, []);

  useEffect(() => {
    let saved = false;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {}
    apply(saved, false);
  }, [apply]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "[" || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      apply(!current.current, false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [apply]);

  return { collapsed, instant, toggle: () => apply(!collapsed, true) };
}

const NAV: Array<{ id: AdminViewId; label: string; icon: typeof FileDiff }> = [
  { id: "patches", label: "Patches", icon: FileDiff },
  { id: "experiments", label: "Experiments", icon: FlaskConical },
  { id: "admins", label: "Admins", icon: UsersRound },
  { id: "rollout", label: "Rollout settings", icon: Gauge },
];

export function AdminSidebar({
  view,
  onNavigate,
  needsReview,
  email,
  collapsed,
  instant,
  onToggle,
}: {
  view: AdminViewId;
  onNavigate: (view: AdminViewId) => void;
  needsReview: number;
  email: string | null;
  collapsed: boolean;
  instant: boolean;
  onToggle: () => void;
}) {
  return (
    <aside
      data-collapsed={collapsed || undefined}
      data-instant={instant || undefined}
      className={cn(
        "group/sidebar relative z-20 flex shrink-0 flex-col border-b border-zinc-200/80 bg-zinc-50/80 md:border-b-0 md:border-r",
        "md:w-[15rem] md:data-[collapsed]:w-[3.75rem]",
        // On-screen morph: strong ease-in-out, under 300ms. Skipped for keyboard and restore.
        "md:transition-[width] md:duration-[260ms] md:ease-[cubic-bezier(0.77,0,0.175,1)] data-[instant]:transition-none motion-reduce:transition-none",
      )}
    >
      {/* Header */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-3 md:px-[0.875rem]">
        <button
          type="button"
          onClick={collapsed ? onToggle : undefined}
          tabIndex={collapsed ? 0 : -1}
          aria-label={collapsed ? "Expand sidebar" : undefined}
          aria-hidden={collapsed ? undefined : true}
          className={cn(
            "group/logo relative flex size-8 shrink-0 items-center justify-center rounded-[0.625rem] bg-zinc-900 text-white",
            "shadow-[0_1px_2px_rgb(0_0_0/0.2),inset_0_1px_0_rgb(255_255_255/0.12)]",
            collapsed ? "cursor-pointer transition-transform duration-150 ease-out active:scale-[0.96]" : "cursor-default",
          )}
        >
          <KnovaMark
            className={cn(
              "size-4 transition-[opacity,filter,transform] duration-200 ease-out",
              collapsed && "group-hover/logo:scale-90 group-hover/logo:opacity-0 group-hover/logo:blur-[2px] group-focus-visible/logo:opacity-0",
            )}
          />
          {collapsed && (
            <PanelLeftOpen
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
              className="absolute scale-90 opacity-0 blur-[2px] transition-[opacity,filter,transform] duration-200 ease-out group-hover/logo:scale-100 group-hover/logo:opacity-100 group-hover/logo:blur-0 group-focus-visible/logo:opacity-100"
            />
          )}
        </button>
        <div className={cn("min-w-0 flex-1 leading-[1.2]", fadeLabel(collapsed))}>
          <p className="truncate font-serif text-[1.125rem] leading-none text-zinc-900">Knova</p>
          <p className="truncate text-[0.6875rem] text-zinc-500">Admin console</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse sidebar"
          title="Collapse sidebar ( [ )"
          className={cn(
            "hidden size-7 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-[background-color,color,opacity,transform] duration-150 ease-out hover:bg-zinc-200/60 hover:text-zinc-700 active:scale-[0.96] md:flex",
            collapsed && "pointer-events-none opacity-0",
          )}
          tabIndex={collapsed ? -1 : 0}
        >
          <PanelLeftClose size={15} strokeWidth={1.75} />
        </button>
      </div>

      {/* Nav */}
      <nav aria-label="Admin sections" className="flex gap-0.5 overflow-x-auto px-2 pb-2 md:mt-1 md:flex-col md:overflow-visible md:px-2.5 md:pb-0">
        <p className={cn("hidden px-2.5 pb-1.5 pt-2 text-[0.6875rem] font-medium text-zinc-400 md:block", fadeLabel(collapsed))}>Workspace</p>
        {NAV.map((item) => {
          const active = view === item.id;
          const Icon = item.icon;
          const count = item.id === "patches" ? needsReview : 0;
          return (
            <NavButton key={item.id} active={active} collapsed={collapsed} label={item.label} onClick={() => onNavigate(item.id)}>
              <span className="relative flex size-4 shrink-0 items-center justify-center">
                <Icon size={16} strokeWidth={active ? 2 : 1.75} className={active ? "text-zinc-900" : "text-zinc-500"} />
                {count > 0 && collapsed && <span className="absolute -right-1 -top-1 size-2 rounded-full bg-amber-500 ring-2 ring-zinc-50" aria-hidden="true" />}
              </span>
              <span className={cn("truncate", fadeLabel(collapsed))}>{item.label}</span>
              {count > 0 && (
                <span
                  className={cn(
                    "ml-auto inline-flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-zinc-900/[0.07] px-1.5 text-[0.6875rem] font-medium tabular-nums text-zinc-700",
                    fadeLabel(collapsed),
                  )}
                >
                  {count > 999 ? "999+" : count}
                  <span className="sr-only"> need review</span>
                </span>
              )}
            </NavButton>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="mt-auto hidden border-t border-zinc-200/70 p-2.5 md:block">
        <div className="flex items-center gap-2.5 rounded-xl px-1 py-1">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-zinc-200 to-zinc-300 text-[0.6875rem] font-semibold uppercase text-zinc-700"
            title={email ?? undefined}
            aria-hidden="true"
          >
            {(email ?? "?").slice(0, 1)}
          </span>
          <div className={cn("min-w-0 flex-1", fadeLabel(collapsed))}>
            <p className="truncate text-[0.75rem] font-medium text-zinc-800">{email ?? "Signed in"}</p>
            <p className="text-[0.6875rem] text-zinc-500">Admin</p>
          </div>
        </div>
        <NavButton collapsed={collapsed} label="Back to site" asLink>
          <LogOut size={16} strokeWidth={1.75} className="shrink-0 rotate-180 text-zinc-500" />
          <span className={cn("truncate", fadeLabel(collapsed))}>Back to site</span>
        </NavButton>
      </div>
    </aside>
  );
}

/** Labels fade quickly on collapse and slightly later on expand, so text never squashes. */
function fadeLabel(collapsed: boolean) {
  return cn(
    "whitespace-nowrap transition-opacity ease-out group-data-[instant]/sidebar:transition-none motion-reduce:transition-none",
    collapsed ? "md:pointer-events-none md:opacity-0 md:duration-100" : "opacity-100 duration-200 md:delay-75",
  );
}

function NavButton({
  active,
  collapsed,
  label,
  onClick,
  asLink,
  children,
}: {
  active?: boolean;
  collapsed: boolean;
  label: string;
  onClick?: () => void;
  asLink?: boolean;
  children: ReactNode;
}) {
  const className = cn(
    "group/item relative flex h-8 w-full shrink-0 items-center gap-2.5 rounded-xl px-2.5 text-[0.8125rem] outline-none",
    "transition-[background-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.98]",
    "focus-visible:ring-2 focus-visible:ring-zinc-900/15",
    active
      ? "bg-paper font-medium text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_0_0_1px_rgb(0_0_0/0.04)]"
      : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900",
  );
  const tooltip = collapsed && (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 hidden -translate-y-1/2 scale-[0.97] whitespace-nowrap rounded-full bg-zinc-900 px-2.5 py-1 text-[0.75rem] font-medium text-white opacity-0 shadow-[0_4px_12px_rgb(0_0_0/0.15)] transition-[opacity,transform] duration-[125ms] ease-out [transform-origin:left_center] group-hover/item:scale-100 group-hover/item:opacity-100 group-hover/item:delay-300 group-focus-visible/item:scale-100 group-focus-visible/item:opacity-100 md:block"
    >
      {label}
    </span>
  );
  if (asLink)
    return (
      <Link to="/" className={cn(className, "mt-0.5")} aria-label={collapsed ? label : undefined}>
        {children}
        {tooltip}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} aria-label={collapsed ? label : undefined} className={className}>
      {children}
      {tooltip}
    </button>
  );
}
