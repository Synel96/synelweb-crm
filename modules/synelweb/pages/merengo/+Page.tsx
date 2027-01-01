import { useState } from "react";
import { navigate } from "vike/client/router";
import { usePageContext } from "vike-react/usePageContext";
import { DataTable, type Column } from "@/components/crm/DataTable";
import { CrmPage, EmptyState } from "@/components/crm/Page";
import { recordHref } from "@/components/crm/useUrlTarget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { formatDate, t } from "@/src/crm/i18n";
import { matchesQuery } from "@/src/crm/operations";
import { useCan } from "@/src/crm/permissions";
import { useCrm } from "@/src/crm/store";
import {
  byUrgency,
  expiresSoon,
  isOpen,
  MERENGO_ID,
  needsInvoice,
  orderPrice,
  STATUSES,
  withStatus,
  type MerengoData,
  type MerengoOrder,
  type OrderStatus,
} from "../../merengo";
import { MerengoDashboard } from "../../MerengoDashboard";
import { MerengoDelete } from "../../MerengoDelete";
import { BackToOrders, MerengoOrderPage } from "../../MerengoOrderPage";

const columns: Column<MerengoOrder>[] = [
  {
    key: "name",
    header: "Név",
    cell: (o) => (
      <>
        {o.name}
        {o.neededBy && (
          <span className="text-muted-foreground block text-xs font-normal md:hidden">
            {formatDate(o.neededBy)}
          </span>
        )}
      </>
    ),
  },
  { key: "occasion", header: "Alkalom", hideOnMobile: true, cell: (o) => o.occasion },
  {
    key: "neededBy",
    header: "Mikorra kell",
    hideOnMobile: true,
    cell: (o) => (
      <span className="whitespace-nowrap">{o.neededBy ? formatDate(o.neededBy) : "—"}</span>
    ),
  },
  {
    key: "status",
    header: "Állapot",
    cell: (o) => (
      <span className="flex flex-wrap gap-1">
        <Badge variant={STATUSES[o.status].badge}>{STATUSES[o.status].label}</Badge>
        {needsInvoice(o) && <Badge variant="warning">Számla kell</Badge>}
        {expiresSoon(o) && <Badge variant="warning">Lejár</Badge>}
      </span>
    ),
  },
  {
    key: "price",
    header: "Ár",
    hideOnMobile: true,
    cell: (o) => <span className="whitespace-nowrap">{orderPrice(o)}</span>,
  },
  {
    key: "submittedAt",
    header: "Beérkezett",
    hideOnMobile: true,
    cell: (o) => <span className="whitespace-nowrap">{formatDate(o.submittedAt)}</span>,
  },
];

export default function Page() {
  const { data, status: loading, store } = useCrm();
  // /merengo?id=… egy rendelés oldala (így az értesítések is ide nyílnak).
  const { id } = usePageContext().urlParsed.search;
  const canDelete = useCan("delete");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"" | "open" | "invoice" | "expires" | OrderStatus>("");
  const orders = (data.addons[MERENGO_ID] as MerengoData | undefined)?.orders ?? [];
  const rows = orders
    .filter((o) => {
      if (!filter) return true;
      if (filter === "open") return isOpen(o);
      if (filter === "expires") return expiresSoon(o);
      return filter === "invoice" ? needsInvoice(o) : o.status === filter;
    })
    .filter((o) => matchesQuery(query, o.name, o.email, o.recipient, o.occasion))
    .sort(byUrgency);

  const setStatus = (id: string, status: OrderStatus) =>
    store.updateAddon<MerengoData>(MERENGO_ID, (current) => ({
      ...current,
      orders: current.orders.map((o) => (o.id === id ? withStatus(o, status, new Date()) : o)),
    }));

  if (id) {
    const order = orders.find((o) => o.id === id);
    return order ? (
      <MerengoOrderPage
        key={id}
        order={order}
        onStatus={(status) => setStatus(id, status)}
        onChanged={() => store.refresh()}
        onDeleted={async () => {
          await navigate("/merengo");
          await store.refresh();
        }}
      />
    ) : (
      <CrmPage title="Merengő">
        {loading !== "loading" && <EmptyState>Ez a rendelés nem található.</EmptyState>}
        <BackToOrders />
      </CrmPage>
    );
  }

  return (
    <CrmPage title="Merengő">
      <p className="text-muted-foreground -mt-3 text-sm">
        A merengo.eu oldalon leadott rendelések. Elöl a nyitottak, a legközelebbi határidővel.
      </p>
      {orders.length > 0 && <MerengoDashboard orders={orders} />}
      {orders.length > 0 && (
        <div role="group" aria-label="Rendelések állapot szerint" className="flex flex-wrap gap-2">
          {(Object.keys(STATUSES) as OrderStatus[]).map((status) => {
            const count = orders.filter((o) => o.status === status).length;
            // Ami üres, azt csak akkor mutatjuk, ha épp az van kiválasztva.
            if (!count && filter !== status) return null;
            return (
              <Button
                key={status}
                size="sm"
                variant={filter === status ? "default" : "outline"}
                aria-pressed={filter === status}
                onClick={() => setFilter(filter === status ? "" : status)}
              >
                {STATUSES[status].label}
                <span className="tabular-nums opacity-70">{count}</span>
              </Button>
            );
          })}
        </div>
      )}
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
          <option value="invoice">Számlát kell küldeni</option>
          <option value="expires">Hamarosan lejár</option>
          {Object.entries(STATUSES).map(([status, { label }]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </div>
      <DataTable
        rows={rows}
        columns={
          canDelete
            ? [
                ...columns,
                {
                  key: "delete",
                  header: "Törlés",
                  className: "w-px text-right",
                  cell: (o) => (
                    <MerengoDelete compact order={o} onDeleted={() => store.refresh()} />
                  ),
                },
              ]
            : columns
        }
        rowLabel={(o) => o.name}
        filtered={query !== "" || filter !== ""}
        onOpen={(o) => void navigate(recordHref("/merengo", o.id))}
      />
    </CrmPage>
  );
}
