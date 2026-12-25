import { useState } from "react";
import { DataTable, type Column } from "@/components/crm/DataTable";
import { CrmPage } from "@/components/crm/Page";
import { useUrlTarget } from "@/components/crm/useUrlTarget";
import { Badge } from "@/components/ui/badge";
import { Input, NativeSelect } from "@/components/ui/input";
import { formatDate, t } from "@/src/crm/i18n";
import { matchesQuery } from "@/src/crm/operations";
import { useCrm } from "@/src/crm/store";
import {
  byUrgency,
  isOpen,
  MERENGO_ID,
  STATUSES,
  withStatus,
  type MerengoData,
  type MerengoOrder,
  type OrderStatus,
} from "../../merengo";
import { MerengoOrderSheet } from "../../MerengoOrderSheet";

const columns: Column<MerengoOrder>[] = [
  { key: "name", header: "Név", cell: (o) => o.name },
  { key: "occasion", header: "Alkalom", hideOnMobile: true, cell: (o) => o.occasion },
  {
    key: "neededBy",
    header: "Mikorra kell",
    cell: (o) => (
      <span className="whitespace-nowrap">{o.neededBy ? formatDate(o.neededBy) : "—"}</span>
    ),
  },
  {
    key: "status",
    header: "Állapot",
    cell: (o) => <Badge variant={STATUSES[o.status].badge}>{STATUSES[o.status].label}</Badge>,
  },
  {
    key: "extras",
    header: "Felárral",
    hideOnMobile: true,
    cell: (o) => o.extras.join(", ") || "—",
  },
  {
    key: "submittedAt",
    header: "Beérkezett",
    hideOnMobile: true,
    cell: (o) => <span className="whitespace-nowrap">{formatDate(o.submittedAt)}</span>,
  },
];

export default function Page() {
  const { data, store } = useCrm();
  const [target, setTarget] = useUrlTarget();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"" | "open" | OrderStatus>("");
  const orders = (data.addons[MERENGO_ID] as MerengoData | undefined)?.orders ?? [];
  const rows = orders
    .filter((o) => !filter || (filter === "open" ? isOpen(o) : o.status === filter))
    .filter((o) => matchesQuery(query, o.name, o.email, o.recipient, o.occasion))
    .sort(byUrgency);

  // Bezáráskor a tartalom a kicsúszó animáció végéig látható marad.
  const id = target?.mode === "edit" ? target.id : null;
  const [lastId, setLastId] = useState(id);
  if (id !== null && id !== lastId) setLastId(id);
  const order = orders.find((o) => o.id === (id ?? lastId)) ?? null;

  const setStatus = (status: OrderStatus) =>
    store.updateAddon<MerengoData>(MERENGO_ID, (current) => ({
      ...current,
      orders: current.orders.map((o) =>
        o.id === order?.id ? withStatus(o, status, new Date()) : o
      ),
    }));

  return (
    <CrmPage title="Merengő">
      <p className="text-muted-foreground -mt-3 text-sm">
        A merengo.eu oldalon leadott rendelések. Elöl a nyitottak, a legközelebbi határidővel.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("common.search")}
          aria-label={t("common.search")}
          className="sm:max-w-xs"
        />
        <NativeSelect
          value={filter}
          onChange={(e) => setFilter(e.target.value as typeof filter)}
          aria-label="Állapot"
          className="sm:w-auto"
        >
          <option value="">Minden állapot</option>
          <option value="open">Nyitott</option>
          {Object.entries(STATUSES).map(([status, { label }]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        rowLabel={(o) => o.name}
        filtered={query !== "" || filter !== ""}
        onOpen={(o) => setTarget({ mode: "edit", id: o.id })}
      />
      <MerengoOrderSheet
        key={order?.id}
        order={order}
        open={id !== null}
        onClose={() => setTarget(null)}
        onStatus={setStatus}
      />
    </CrmPage>
  );
}
