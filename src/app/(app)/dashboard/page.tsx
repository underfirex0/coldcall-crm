import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/stat-card";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STATUS_META } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import Link from "next/link";
import type { Company } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    { count: callsToday },
    { count: meetingsBooked },
    { count: openLeads },
    { data: queue },
    { data: overdueFollowUps },
  ] = await Promise.all([
    supabase
      .from("activities")
      .select("id", { count: "exact", head: true })
      .eq("type", "call")
      .gte("created_at", todayStart.toISOString()),
    supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .eq("status", "meeting_booked"),
    supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .not("status", "in", "(won_client,wrong_number,not_interested,do_not_call,lost,missing_phone)"),
    supabase
      .from("companies")
      .select("*, industries(id, name)")
      .in("status", ["not_contacted", "to_call_back", "no_answer", "busy_line"])
      .order("priority", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(8),
    supabase
      .from("companies")
      .select("*, industries(id, name)")
      .not("next_follow_up_at", "is", null)
      .lte("next_follow_up_at", new Date().toISOString())
      .order("next_follow_up_at", { ascending: true })
      .limit(6),
  ]);

  const queueRows = (queue ?? []) as Company[];
  const overdueRows = (overdueFollowUps ?? []) as Company[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-ink-900">Good to see you</h1>
        <p className="text-sm text-ink-500">Here&apos;s what needs your attention today.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Calls today" value={callsToday ?? 0} />
        <StatCard label="Meetings booked" value={meetingsBooked ?? 0} hint="all time" trend="up" />
        <StatCard label="Open leads" value={openLeads ?? 0} hint="in active pipeline" />
        <StatCard label="Overdue follow-ups" value={overdueRows.length} hint="need action now" trend={overdueRows.length ? "down" : "flat"} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Next up to call</CardTitle>
            <Link href="/calls" className="text-xs font-medium text-accent-600 hover:underline">
              Open call workspace →
            </Link>
          </CardHeader>
          <CardBody className="divide-y divide-border p-0">
            {queueRows.length === 0 && (
              <p className="px-5 py-6 text-sm text-ink-500">Queue is empty — nice work.</p>
            )}
            {queueRows.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-ink-900">{c.name}</p>
                  <p className="text-xs text-ink-500">
                    {c.industries?.name ?? c.source_sheet} · {c.phone ?? "no phone"}
                  </p>
                </div>
                <Badge color={STATUS_META[c.status].color}>{STATUS_META[c.status].label}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overdue follow-ups</CardTitle>
          </CardHeader>
          <CardBody className="divide-y divide-border p-0">
            {overdueRows.length === 0 && (
              <p className="px-5 py-6 text-sm text-ink-500">Nothing overdue right now.</p>
            )}
            {overdueRows.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-ink-900">{c.name}</p>
                  <p className="text-xs text-ink-500">Due {formatDateTime(c.next_follow_up_at)}</p>
                </div>
                <Badge color={STATUS_META[c.status].color}>{STATUS_META[c.status].label}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
