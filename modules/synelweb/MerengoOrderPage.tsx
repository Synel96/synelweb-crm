import { ArrowLeftIcon, DownloadIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label, NativeSelect } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { accentButton, CrmPage } from "@/components/crm/Page";
import { formatDate, formatDateTime, formatMoney } from "@/src/crm/i18n";
import { useCan } from "@/src/crm/permissions";
import { getApiClient } from "@/src/crm/remote";
import { MerengoDelete } from "./MerengoDelete";
import { MerengoExtension } from "./MerengoExtension";
import { MerengoGift } from "./MerengoGift";
import { MerengoPackage } from "./MerengoPackage";
import { MerengoPassword } from "./MerengoPassword";
import { MerengoPayment } from "./MerengoPayment";
import {
  billingLines,
  canSetStatus,
  expiresSoon,
  filesExpireAt,
  hasGift,
  LANGUAGES,
  priceText,
  STATUSES,
  type MerengoOrder,
  type OrderFile,
  type OrderStatus,
} from "./merengo";

/** A szokásos következő lépés egy gombbal. */
const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  paid: { status: "in_progress", label: "Elkezdem" },
};

/** Egy rendelés teljes oldala: balra, amiből készül, jobbra az állapota és az adatai. */
export function MerengoOrderPage({
  order,
  onStatus,
  onChanged,
  onDeleted,
}: {
  order: MerengoOrder;
  onStatus: (status: OrderStatus) => void;
  /** A szerver módosította: friss adat kell. */
  onChanged: () => Promise<void>;
  onDeleted: () => Promise<void>;
}) {
  const canEdit = useCan("edit");
  const canDelete = useCan("delete");
  const [error, setError] = useState(false);

  const of = (kind: OrderFile["kind"], key?: "place" | "figure", index?: number) =>
    order.files.filter((f) => f.kind === kind && (!key || f[key] === (index ?? null)));
  const download = (file: OrderFile) => {
    setError(false);
    void openOriginal(file).then((ok) => setError(!ok));
  };
  const next = NEXT[order.status];
  const expires = filesExpireAt(order);

  return (
    <CrmPage title={order.name}>
      <div className="-mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <BackToOrders />
        <p className="text-muted-foreground">
          {order.number} · {order.occasion}
          {order.submittedAt && ` · beérkezett: ${formatDateTime(order.submittedAt)}`}
        </p>
        {canDelete && (
          <div className="sm:ml-auto">
            <MerengoDelete order={order} onDeleted={onDeleted} />
          </div>
        )}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="gap-6 lg:sticky lg:top-6 lg:order-last">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="merengo-status">Állapot</Label>
                <NativeSelect
                  id="merengo-status"
                  value={order.status}
                  disabled={!canEdit}
                  onChange={(e) => onStatus(e.target.value as OrderStatus)}
                >
                  {Object.entries(STATUSES)
                    .filter(([id]) => canSetStatus(order, id as OrderStatus))
                    .map(([id, { label }]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                </NativeSelect>
              </div>
              {canEdit && next && (
                <Button className={accentButton} onClick={() => onStatus(next.status)}>
                  {next.label}
                </Button>
              )}
            </div>
            <p className="text-muted-foreground text-xs">
              {order.filesDeletedAt
                ? `A vevő feltöltött képei és zenéi törölve: ${formatDate(order.filesDeletedAt)}`
                : expires
                  ? `A vevő feltöltött képei és zenéi ekkor törlődnek: ${formatDate(expires)}`
                  : `Az „Átadva” vagy a „Lemondva” után ${order.keepDays} nappal törlődnek a vevő feltöltött képei és zenéi.`}
            </p>
            {order.onlineUntil && (
              <p className={expiresSoon(order) ? "text-sm" : "text-muted-foreground text-xs"}>
                Az emlék eddig érhető el: {formatDate(order.onlineUntil)}{" "}
                {order.expiryWarnedAt
                  ? `A vevőnek megírtuk: ${formatDate(order.expiryWarnedAt)}`
                  : "Lejárat előtt 45 nappal a vevő levelet kap."}
              </p>
            )}
            {canEdit && <MerengoExtension order={order} onChanged={onChanged} />}
          </div>

          <MerengoPayment order={order} canEdit={canEdit} onChanged={onChanged} />
          {canEdit && hasGift(order) && <MerengoPassword key={order.id} order={order} />}

          {order.price && (
            <dl aria-label="Ár" className="flex flex-col gap-1.5 text-sm">
              {order.price.lines.map(({ name, amount }) => (
                <div key={name} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="whitespace-nowrap tabular-nums">{formatMoney(amount)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t pt-2 text-base font-semibold">
                <dt>Összesen</dt>
                <dd className="whitespace-nowrap tabular-nums">{priceText(order.price)}</dd>
              </div>
              {order.price.atLeast && (
                <p className="text-muted-foreground text-xs">
                  Az egyedi fő helyszín pontos árát az elfogadáskor add meg.
                </p>
              )}
            </dl>
          )}

          {!order.price && order.extras.length > 0 && (
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-medium">Felárral:</span>
              {order.extras.map((extra) => (
                <Badge key={extra} variant="warning">
                  {extra}
                </Badge>
              ))}
            </p>
          )}

          <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-1">
            <Fact label="E-mail">
              <a href={`mailto:${order.email}`} className="text-(--crm-accent) hover:underline">
                {order.email}
              </a>
            </Fact>
            <Fact label="Telefon">
              {order.phone && (
                <a href={`tel:${order.phone}`} className="text-(--crm-accent) hover:underline">
                  {order.phone}
                </a>
              )}
            </Fact>
            <Fact label="Nyelv">{LANGUAGES[order.language]}</Fact>
            <Fact label="Számlázási adatok">
              {order.billing && (
                <span className="whitespace-pre-line select-all">
                  {billingLines(order).join("\n")}
                </span>
              )}
            </Fact>
            <Fact label="Fizetés módja">{order.payment}</Fact>
            <Fact label="Azonnal kezdhetjük">
              {order.earlyStart ? "Igen" : "Nem kérte (elálláskor teljes összeg jár vissza)"}
            </Fact>
            <Fact label="Mikorra kell">{order.neededBy && formatDate(order.neededBy)}</Fact>
            <Fact label="Kinek szól">{order.recipient}</Fact>
            <Fact label="QR-kártya">{order.card}</Fact>
            <Fact label="Megmutatható referenciaként">{order.reference ? "Igen" : "Nem"}</Fact>
            {order.dealId && (
              <Fact label="Üzlet">
                <a
                  href={`/deals?id=${encodeURIComponent(order.dealId)}`}
                  className="text-(--crm-accent) hover:underline"
                >
                  Megnyitás
                </a>
              </Fact>
            )}
          </dl>
        </Card>
        <div className="flex min-w-0 flex-col gap-6">
          {error && (
            <p role="alert" className="text-destructive">
              A fájlt nem sikerült megnyitni. Próbáld újra!
            </p>
          )}

          {canEdit && hasGift(order) && (
            <MerengoGift key={order.id} order={order} onChanged={onChanged} />
          )}

          <MerengoPackage order={order} />

          <Part title={`Fő helyszín: ${order.scene}`}>
            <Words label="Felirat">{order.sceneTitle}</Words>
            <Words label="Az egyedi helyszín">{order.sceneIdea}</Words>
            <Photos files={of("memory")} onOpen={download} />
            <Songs files={of("audio", "place")} onOpen={download} />
            <Words label="Jogdíjmentes zene">{order.sceneMusic}</Words>
          </Part>

          {order.places.map((place, i) => (
            <Part key={i} title={`${i + 1}. helyszín: ${place.title}`}>
              <Words>{place.story}</Words>
              <Photos files={of("place", "place", i + 1)} onOpen={download} />
              <Songs files={of("audio", "place", i + 1)} onOpen={download} />
              <Words label="Jogdíjmentes zene">{place.music}</Words>
            </Part>
          ))}

          {order.figures.map((figure, i) => (
            <Part
              key={i}
              title={`${figure.kind === "pet" ? "Kisállat" : "Személy"}: ${figure.name}`}
            >
              <Words>{figure.about}</Words>
              <Photos files={of("model", "figure", i + 1)} onOpen={download} />
            </Part>
          ))}

          {order.letter && (
            <Part title="A levél">
              <Words>{order.letter}</Words>
            </Part>
          )}
        </div>
      </div>
    </CrmPage>
  );
}

export function BackToOrders() {
  return (
    <a
      href="/merengo"
      className="inline-flex items-center gap-1.5 py-1 font-medium text-(--crm-accent) hover:underline"
    >
      <ArrowLeftIcon className="size-4" aria-hidden />
      Vissza a rendelésekhez
    </a>
  );
}

/** Az eredeti fájl új lapon, a backend rövid ideig érvényes linkjével. */
async function openOriginal(file: OrderFile): Promise<boolean> {
  // Az ablakot rögtön megnyitjuk (különben a böngésző felugró ablakként tiltaná).
  const win = window.open("", "_blank");
  try {
    const url = await getApiClient()!.merengoFileUrl(file.id);
    if (win) {
      win.opener = null;
      win.location.href = url;
    } else window.location.assign(url);
    return true;
  } catch {
    win?.close();
    return false;
  }
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="break-words">{children || "—"}</dd>
    </div>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card role="region" aria-label={title} className="gap-4">
      <h2 className="text-lg font-semibold break-words">{title}</h2>
      {children}
    </Card>
  );
}

function Words({ label, children }: { label?: string; children: string }) {
  if (!children) return null;
  return (
    <div className="flex flex-col gap-0.5">
      {label && <p className="text-muted-foreground text-xs">{label}</p>}
      <p className="max-w-[65ch] leading-relaxed break-words whitespace-pre-line">{children}</p>
    </div>
  );
}

type FilesProps = { files: OrderFile[]; onOpen: (file: OrderFile) => void };

function Photos({ files, onOpen }: FilesProps) {
  if (!files.length) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
      {files.map((file) => (
        <li key={file.id} className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            onClick={() => onOpen(file)}
            aria-label={`Az eredeti kép megnyitása: ${file.name}`}
            className="bg-muted aspect-square overflow-hidden rounded-lg border"
          >
            <img
              src={getApiClient()?.merengoPreview(file.id)}
              alt={file.note || file.name}
              loading="lazy"
              className="size-full object-cover"
            />
          </button>
          {file.note && <p className="text-xs break-words">{file.note}</p>}
        </li>
      ))}
    </ul>
  );
}

function Songs({ files, onOpen }: FilesProps) {
  return files.map((file) => (
    <div key={file.id} className="flex flex-col gap-1.5">
      <p className="text-sm break-words">
        Zene: {file.name}
        {file.note && <span className="text-muted-foreground"> · {file.note}</span>}
      </p>
      <div className="flex items-center gap-2">
        <audio
          controls
          preload="none"
          src={getApiClient()?.merengoPreview(file.id)}
          aria-label={file.name}
          className="h-10 w-full min-w-0 flex-1"
        />
        <Button
          variant="outline"
          size="icon"
          aria-label={`Az eredeti zene letöltése: ${file.name}`}
          onClick={() => onOpen(file)}
        >
          <DownloadIcon />
        </Button>
      </div>
    </div>
  ));
}
