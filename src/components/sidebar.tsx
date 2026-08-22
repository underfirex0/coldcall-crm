"use client";

import { NAV_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  PhoneCall,
  Kanban,
  Table,
  BarChart3,
  Calendar,
  FileText,
  Settings,
  LogOut,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const ICONS: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "phone-call": PhoneCall,
  kanban: Kanban,
  table: Table,
  "chart-bar": BarChart3,
  calendar: Calendar,
  "file-text": FileText,
  settings: Settings,
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-border bg-surface">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-600 text-sm font-semibold text-white">
          C
        </div>
        <span className="text-sm font-medium">ColdCall CRM</span>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = pathname?.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-accent-50 font-medium text-accent-700"
                  : "text-ink-500 hover:bg-ink-900/5 hover:text-ink-900"
              )}
            >
              <Icon size={17} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-500 hover:bg-ink-900/5 hover:text-ink-900"
        >
          <LogOut size={17} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
