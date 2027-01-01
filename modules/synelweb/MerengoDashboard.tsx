import {
  BanknoteIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
  ClockIcon,
  GiftIcon,
  ListTodoIcon,
} from "lucide-react";
import { KpiCard, KpiGrid } from "@/components/crm/Page";
import { recordHref } from "@/components/crm/useUrlTarget";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/src/crm/i18n";
import { overview, tasksOf, type MerengoOrder, type Task } from "./merengo";

function dayText(days: number): string {
  if (days < 0) return `${-days} nap késés`;
  if (days === 0) return "Ma";
  return days === 1 ? "Holnap" : `${days} nap`;
}

const dayBadge = ({ days, kind }: Task) => {
  if (days === null || kind === "expires") return "outline";
  if (days < 0) return "danger";
  return days <= 3 ? "warning" : "outline";
};

/** A lista fölött: hány rendelés van, mennyi pénz, és mi vár ránk. */
export function MerengoDashboard({ orders }: { orders: MerengoOrder[] }) {
  const tasks = tasksOf(orders);
  const late = tasks.filter(({ days }) => days !== null && days < 0).length;
  const numbers = overview(orders);
  return (
    <>
      <KpiGrid count={4}>
        <KpiCard
          label="Nyitott rendelés"
          value={String(numbers.open)}
          icon={GiftIcon}
          hint={`${orders.length} összesen`}
        />
        <KpiCard
          label="Teendő"
          value={String(tasks.length)}
          icon={ListTodoIcon}
          tone={late ? "danger" : "accent"}
          valueTone={late ? "danger" : undefined}
          hint={late ? `${late} csúszik` : "Semmi sem csúszik"}
        />
        <KpiCard
          label="Fizetésre vár"
          value={String(numbers.awaiting)}
          icon={ClockIcon}
          tone="muted"
          hint={numbers.awaiting ? formatMoney(numbers.awaitingMoney) : undefined}
        />
        <KpiCard
          label="Befizetve e hónapban"
          value={formatMoney(numbers.monthMoney)}
          icon={BanknoteIcon}
          tone="success"
          valueTone="success"
          hint={`${formatMoney(numbers.allMoney)} összesen`}
        />
      </KpiGrid>
      <Card>
        <CardTitle>Teendők</CardTitle>
        {tasks.length ? (
          <ul className="-mx-2 flex flex-col divide-y">
            {tasks.map((task) => (
              <li key={task.order.id + task.kind}>
                <a
                  href={recordHref("/merengo", task.order.id)}
                  className="hover:bg-muted/60 flex items-center gap-3 rounded-lg px-2 py-3 focus-visible:outline-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{task.label}</span>
                    <span className="text-muted-foreground block truncate text-xs">
                      {[task.order.name, task.order.occasion, task.order.number]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  {task.days !== null && (
                    <Badge variant={dayBadge(task)}>{dayText(task.days)}</Badge>
                  )}
                  <ChevronRightIcon aria-hidden className="text-muted-foreground size-4 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <CheckCircle2Icon aria-hidden className="size-4 text-emerald-600" />
            Most nincs teendőd.
          </p>
        )}
      </Card>
    </>
  );
}
