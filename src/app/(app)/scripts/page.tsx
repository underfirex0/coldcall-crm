import { createClient } from "@/lib/supabase/server";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function ScriptsPage() {
  const supabase = createClient();
  const { data: scripts } = await supabase
    .from("call_scripts")
    .select("*, industries(name)")
    .order("title");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium text-ink-900">Scripts &amp; objection handling</h1>
        <p className="text-sm text-ink-500">
          Per-industry scripts shown automatically in the call workspace. Managed here, edited by admins.
        </p>
      </div>

      {(scripts ?? []).length === 0 && (
        <Card>
          <CardBody className="py-10 text-center text-sm text-ink-500">
            No scripts yet. Add rows to <code className="rounded bg-ink-900/5 px-1">call_scripts</code>{" "}
            in Supabase, or build an editor here once the core flow is validated.
          </CardBody>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {(scripts ?? []).map((s) => (
          <Card key={s.id}>
            <CardHeader>
              <CardTitle>
                {s.title} {s.industries?.name && <span className="text-ink-500">· {s.industries.name}</span>}
              </CardTitle>
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              {s.opening && (
                <div>
                  <p className="mb-1 text-xs font-medium text-ink-500">Opening</p>
                  <p className="text-ink-700">{s.opening}</p>
                </div>
              )}
              {s.pitch && (
                <div>
                  <p className="mb-1 text-xs font-medium text-ink-500">Pitch</p>
                  <p className="text-ink-700">{s.pitch}</p>
                </div>
              )}
              {Array.isArray(s.objections) && s.objections.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-medium text-ink-500">Objections</p>
                  <ul className="space-y-1 text-ink-700">
                    {s.objections.map((o: { objection: string; response: string }, i: number) => (
                      <li key={i}>
                        <span className="font-medium">{o.objection}</span> — {o.response}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}
