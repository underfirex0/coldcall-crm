"use client";

import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { STATUS_META } from "@/lib/constants";
import type { Activity, Company } from "@/lib/types";
import { formatDateTime, timeAgo } from "@/lib/utils";
import { X, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";

export function LeadDrawer({ company, onClose }: { company: Company; onClose: () => void }) {
  const supabase = createClient();
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    supabase
      .from("activities")
      .select("*")
      .eq("company_id", company.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (!cancelled) {
          setActivities((data ?? []) as Activity[]);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [company.id, supabase]);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-ink-900/20" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-md flex-col bg-surface shadow-soft">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-xs text-ink-500">{company.industries?.name ?? company.source_sheet}</p>
            <h2 className="text-base font-medium text-ink-900">{company.name}</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-ink-900/5">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Badge color={STATUS_META[company.status].color}>{STATUS_META[company.status].label}</Badge>
            </div>
            <p className="text-ink-700">{company.phone ?? "No phone on file"}</p>
            <p className="text-ink-700">
              {company.address ?? "—"}, {company.city}
            </p>
            {company.website && (
              <a
                href={company.website}
                target="_blank"
                className="inline-flex items-center gap-1 text-accent-600 hover:underline"
              >
                {company.website} <ExternalLink size={12} />
              </a>
            )}
          </div>

          {company.notes && (
            <div>
              <p className="mb-1 text-xs font-medium text-ink-500">Notes</p>
              <p className="text-sm text-ink-700">{company.notes}</p>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-medium text-ink-500">Activity history</p>
            {loading && <p className="text-sm text-ink-500">Loading…</p>}
            {!loading && activities.length === 0 && (
              <p className="text-sm text-ink-500">No calls logged yet.</p>
            )}
            <div className="space-y-3">
              {activities.map((a) => (
                <div key={a.id} className="rounded-xl border border-border p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink-900">
                      {a.outcome ? STATUS_META[a.outcome].label : a.type}
                    </span>
                    <span className="text-xs text-ink-500">{timeAgo(a.created_at)}</span>
                  </div>
                  {a.notes && <p className="mt-1 text-ink-700">{a.notes}</p>}
                  <p className="mt-1 text-xs text-ink-500">{formatDateTime(a.created_at)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
