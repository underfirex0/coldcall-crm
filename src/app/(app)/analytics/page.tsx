import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { SimpleBarChart } from "@/components/charts/bar-chart";
import { STATUS_META } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const supabase = createClient();

  const [{ data: funnel }, { data: repPerf }, { data: byIndustry }] = await Promise.all([
    supabase.from("v_funnel_counts").select("*"),
    supabase.from("v_rep_performance").select("*").order("meetings_booked", { ascending: false }),
    supabase
      .from("companies")
      .select("status, industries(name)")
      .in("status", ["meeting_booked", "proposal_sent", "negotiation", "won_client"]),
  ]);

  const funnelData = (funnel ?? []).map((f: { status: string; count: number }) => ({
    label: STATUS_META[f.status as keyof typeof STATUS_META]?.label ?? f.status,
    count: f.count,
  }));

  type IndustryRow = { industries: { name: string } | { name: string }[] | null };
  const industryCounts: Record<string, number> = {};
  for (const row of (byIndustry ?? []) as IndustryRow[]) {
    const rel = row.industries;
    const name = Array.isArray(rel) ? rel[0]?.name : rel?.name;
    const key = name ?? "Unknown";
    industryCounts[key] = (industryCounts[key] ?? 0) + 1;
  }
  const industryData = Object.entries(industryCounts).map(([label, count]) => ({ label, count }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-ink-900">Analytics</h1>
        <p className="text-sm text-ink-500">Funnel health, conversion by vertical, rep performance.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Funnel — leads by status</CardTitle>
        </CardHeader>
        <CardBody>
          <SimpleBarChart data={funnelData} dataKey="count" labelKey="label" />
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Meetings/deals by industry</CardTitle>
          </CardHeader>
          <CardBody>
            <SimpleBarChart data={industryData} dataKey="count" labelKey="label" color="#256350" />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rep leaderboard</CardTitle>
          </CardHeader>
          <CardBody className="divide-y divide-border p-0">
            {(repPerf ?? []).map(
              (r: { rep_id: string; full_name: string; total_calls: number; meetings_booked: number }) => (
                <div key={r.rep_id} className="flex items-center justify-between px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium text-ink-900">{r.full_name}</p>
                    <p className="text-xs text-ink-500">{r.total_calls} calls</p>
                  </div>
                  <p className="font-medium text-accent-600">{r.meetings_booked} meetings</p>
                </div>
              )
            )}
            {(repPerf ?? []).length === 0 && (
              <p className="px-5 py-6 text-sm text-ink-500">No activity logged yet.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
