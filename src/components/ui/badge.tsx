import { cn } from "@/lib/utils";

const COLOR_MAP: Record<string, string> = {
  ink: "bg-ink-900/5 text-ink-700 border-ink-300/40",
  amber: "bg-warn-100 text-warn-700 border-warn-500/30",
  blue: "bg-blue-50 text-blue-700 border-blue-300",
  accent: "bg-accent-50 text-accent-700 border-accent-300",
  green: "bg-accent-50 text-accent-700 border-accent-300",
  gray: "bg-ink-900/5 text-ink-500 border-ink-300/40",
  red: "bg-danger-100 text-danger-700 border-danger-500/30",
  danger: "bg-danger-100 text-danger-700 border-danger-500/30",
  warn: "bg-warn-100 text-warn-700 border-warn-500/30",
};

export function Badge({
  children,
  color = "ink",
  className,
}: {
  children: React.ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        COLOR_MAP[color] ?? COLOR_MAP.ink,
        className
      )}
    >
      {children}
    </span>
  );
}
