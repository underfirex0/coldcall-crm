import { Card, CardBody } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  trend,
}: {
  label: string;
  value: string | number;
  hint?: string;
  trend?: "up" | "down" | "flat";
}) {
  return (
    <Card>
      <CardBody className="space-y-1.5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
        <p className="text-2xl font-semibold text-ink-900">{value}</p>
        {hint && (
          <p
            className={cn(
              "text-xs",
              trend === "up" && "text-accent-600",
              trend === "down" && "text-danger-500",
              (!trend || trend === "flat") && "text-ink-500"
            )}
          >
            {hint}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
