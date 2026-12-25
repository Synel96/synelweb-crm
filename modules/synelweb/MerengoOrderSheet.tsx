import { DownloadIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label, NativeSelect } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { accentButton } from "@/components/crm/Page";
import { formatDate, formatDateTime } from "@/src/crm/i18n";
import { useCan } from "@/src/crm/permissions";
import { getApiClient } from "@/src/crm/remote";
import {
  filesExpireAt,
  STATUSES,
  type MerengoOrder,
  type OrderFile,
  type OrderStatus,
} from "./merengo";

/** A szokásos következő lépés egy gombbal. */
const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  new: { status: "in_progress", label: "Elkezdem" },
  in_progress: { status: "delivered", label: "Átadtam" },
};

export function MerengoOrderSheet({
  order,
  open,
  onClose,
  onStatus,
}: {
  order: MerengoOrder | null;
  open: boolean;
  onClose: () => void;
  onStatus: (status: OrderStatus) => void;
}) {
  const canEdit = useCan("edit");
  const [error, setError] = useState(false);

  if (!order) return null;
  const of = (kind: OrderFile["kind"], key?: "place" | "figure", index?: number) =>
    order.files.filter((f) => f.kind === kind && (!key || f[key] === (index ?? null)));
  const download = (file: OrderFile) => {
    setError(false);
    void openOriginal(file).then((ok) => setError(!ok));
  };
  const next = NEXT[order.status];
  const expires = filesExpireAt(order);

  return (
    <Sheet open={open} onOpenChange={(value) => !value && onClose()}>
      <SheetContent className="w-full overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{order.name}</SheetTitle>
          <SheetDescription>
            {order.occasion}
            {order.submittedAt && ` · beérkezett: ${formatDateTime(order.submittedAt)}`}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-7 px-4 pb-8">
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
                  {Object.entries(STATUSES).map(([id, { label }]) => (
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
                ? `A képek és a zenék törölve: ${formatDate(order.filesDeletedAt)}`
                : expires
                  ? `A képek és a zenék ekkor törlődnek: ${formatDate(expires)}`
                  : `Az „Átadva” vagy a „Lemondva” után ${order.keepDays} nappal a képek és a zenék törlődnek.`}
            </p>
          </div>

          {order.extras.length > 0 && (
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-medium">Felárral:</span>
              {order.extras.map((extra) => (
                <Badge key={extra} variant="warning">
                  {extra}
                </Badge>
              ))}
            </p>
          )}

          <dl className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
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

          {error && (
            <p role="alert" className="text-destructive">
              A fájlt nem sikerült megnyitni. Próbáld újra!
            </p>
          )}

          <Part title={`Fő helyszín: ${order.scene}`}>
            <Words label="Felirat">{order.sceneTitle}</Words>
            <Words label="Az egyedi helyszín">{order.sceneIdea}</Words>
            <Photos files={of("memory")} onOpen={download} />
            <Songs files={of("audio", "place")} onOpen={download} />
          </Part>

          {order.places.map((place, i) => (
            <Part key={i} title={`${i + 1}. helyszín: ${place.title}`}>
              <Words>{place.story}</Words>
              <Photos files={of("place", "place", i + 1)} onOpen={download} />
              <Songs files={of("audio", "place", i + 1)} onOpen={download} />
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
      </SheetContent>
    </Sheet>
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
    <section className="flex flex-col gap-3 border-t pt-5">
      <h3 className="text-base font-semibold break-words">{title}</h3>
      {children}
    </section>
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
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
