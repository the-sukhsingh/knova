import { cn } from "#/lib/utils";

// Shared control styles for the whole app, matching the admin console:
// pill controls, hairline borders, layered shadows and a 150ms ease-out press.

const press =
  "transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0";

export const buttonClass = {
  primary: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-zinc-900 pl-3 pr-3.5 text-[0.8125rem] font-medium text-white shadow-[0_1px_2px_rgb(0_0_0/0.12),inset_0_1px_0_rgb(255_255_255/0.08)] hover:bg-zinc-800 ws-dark:bg-zinc-100 ws-dark:text-zinc-900 ws-dark:hover:bg-paper",
    press,
  ),
  secondary: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-200 bg-paper pl-3 pr-3.5 text-[0.8125rem] font-medium text-zinc-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-zinc-300 hover:text-zinc-900 ws-dark:border-zinc-800 ws-dark:bg-zinc-900 ws-dark:text-zinc-200 ws-dark:hover:border-zinc-700 ws-dark:hover:text-white",
    press,
  ),
  danger: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-zinc-200 bg-paper pl-3 pr-3.5 text-[0.8125rem] font-medium text-rose-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-rose-200 hover:bg-rose-50",
    press,
  ),
  ghost: cn(
    "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[0.8125rem] text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 ws-dark:text-zinc-400 ws-dark:hover:bg-zinc-800 ws-dark:hover:text-white",
    press,
  ),
  icon: cn(
    "inline-flex size-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 ws-dark:text-zinc-400 ws-dark:hover:bg-zinc-800 ws-dark:hover:text-white",
    press,
  ),
};

/** Larger pill sizes for marketing surfaces such as the landing page. */
export const largeButton = "h-10 pl-4 pr-[1.125rem] text-[0.875rem]";

export const inputClass =
  "h-8 rounded-full border border-zinc-200 bg-paper px-3.5 text-base text-zinc-900 outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-zinc-400 hover:border-zinc-300 focus:border-zinc-400 focus:ring-[3px] focus:ring-zinc-900/8 sm:text-[0.8125rem] ws-dark:border-zinc-800 ws-dark:bg-zinc-900 ws-dark:text-zinc-100";

/** Raised surface: transparent border keeps an edge in forced-colors mode. */
export const surfaceClass =
  "rounded-2xl border border-transparent bg-paper shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04)] ws-dark:bg-zinc-900 ws-dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]";

export const interactiveSurfaceClass = cn(
  surfaceClass,
  "transition-[box-shadow,transform] duration-200 ease-out hover:shadow-[0_0_0_1px_rgb(0_0_0/0.09),0_2px_4px_rgb(0_0_0/0.04),0_8px_20px_-8px_rgb(0_0_0/0.12)] active:scale-[0.99]",
);
