import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STATUS_META } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = createClient();
  const [{ data: profiles }, { data: industries }] = await Promise.all([
    supabase.from("profiles").select("*").order("full_name"),
    supabase.from("industries").select("*").order("name"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-ink-900">Settings</h1>
        <p className="text-sm text-ink-500">Team, industries, and pipeline configuration.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Team</CardTitle>
        </CardHeader>
        <CardBody className="divide-y divide-border p-0">
          {(profiles ?? []).map((p) => (
            <div key={p.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="font-medium text-ink-900">{p.full_name}</span>
              <Badge color="ink">{p.role}</Badge>
            </div>
          ))}
          {(profiles ?? []).length === 0 && (
            <p className="px-5 py-6 text-sm text-ink-500">
              No team members yet — invite users from the Supabase Auth dashboard.
            </p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Industries</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-wrap gap-2">
          {(industries ?? []).map((i) => (
            <Badge key={i.id} color="ink">
              {i.name}
            </Badge>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Status pipeline</CardTitle>
        </CardHeader>
        <CardBody className="flex flex-wrap gap-2">
          {Object.entries(STATUS_META).map(([key, meta]) => (
            <Badge key={key} color={meta.color}>
              {meta.label}
            </Badge>
          ))}
        </CardBody>
        <CardBody className="pt-0 text-xs text-ink-500">
          Statuses are defined in <code className="rounded bg-ink-900/5 px-1">supabase/schema.sql</code>{" "}
          as an enum. Changing them requires a migration — see README.
        </CardBody>
      </Card>
    </div>
  );
}
