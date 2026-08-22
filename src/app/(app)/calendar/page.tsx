import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const supabase = createClient();

  const { data: tasks } = await supabase
    .from("tasks")
    .select("*, companies(name, phone)")
    .eq("status", "pending")
    .order("due_at", { ascending: true })
    .limit(100);

  const now = new Date();
  const overdue = (tasks ?? []).filter((t) => new Date(t.due_at) < now);
  const upcoming = (tasks ?? []).filter((t) => new Date(t.due_at) >= now);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-ink-900">Calendar &amp; follow-ups</h1>
        <p className="text-sm text-ink-500">Every callback and meeting created from the call workspace lands here.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Overdue ({overdue.length})</CardTitle>
        </CardHeader>
        <CardBody className="divide-y divide-border p-0">
          {overdue.length === 0 && <p className="px-5 py-6 text-sm text-ink-500">Nothing overdue.</p>}
          {overdue.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div>
                <p className="font-medium text-ink-900">{t.title}</p>
                <p className="text-xs text-ink-500">{t.companies?.phone ?? "no phone"}</p>
              </div>
              <Badge color="red">{formatDateTime(t.due_at)}</Badge>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upcoming ({upcoming.length})</CardTitle>
        </CardHeader>
        <CardBody className="divide-y divide-border p-0">
          {upcoming.length === 0 && <p className="px-5 py-6 text-sm text-ink-500">Nothing scheduled yet.</p>}
          {upcoming.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div>
                <p className="font-medium text-ink-900">{t.title}</p>
                <p className="text-xs text-ink-500">{t.companies?.phone ?? "no phone"}</p>
              </div>
              <Badge color="blue">{formatDateTime(t.due_at)}</Badge>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
