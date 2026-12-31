import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { accentButton } from "@/components/crm/Page";
import { formatDate, formatMoney } from "@/src/crm/i18n";
import { ApiError, getApiClient } from "@/src/crm/remote";
import {
  billingLines,
  canOffer,
  invoiceProblem,
  needsInvoice,
  noteLabel,
  type MerengoOrder,
} from "./merengo";

/** Rendelés elfogadása az árral és a határidővel, majd a fizetés beérkezése (mindkettő levéllel jár), végül a számla. */
export function MerengoPayment({
  order,
  canEdit,
  onChanged,
}: {
  order: MerengoOrder;
  canEdit: boolean;
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [unsent, setUnsent] = useState(false);
  const [again, setAgain] = useState(false);
  const api = getApiClient();
  const id = order.id.replace("mo-", "");

  const run = async (action: () => Promise<{ sent: boolean }>, letter = true) => {
    setBusy(true);
    setError("");
    try {
      const { sent } = await action();
      if (letter) setUnsent(!sent);
      setOpen(false);
      await onChanged();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status >= 400 && !err.message.startsWith("HTTP")
          ? err.message
          : "Nem sikerült elérni a szervert. Próbáld újra!"
      );
    } finally {
      setBusy(false);
    }
  };

  const paid = () => run(() => api!.merengoPaid(id));
  const invoice = (sent: boolean) => run(() => api!.merengoInvoice(id, sent), false);
  const sendInvoice = (file: File) =>
    run(async () => {
      const result = await api!.merengoSendInvoice(id, file);
      setAgain(false);
      return result;
    }, false);
  const offer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(() =>
      api!.merengoOffer(id, {
        price: Number(data.get("price")),
        days: Number(data.get("days")),
        note: String(data.get("note")).trim(),
      })
    );
  };

  const may = canEdit && api !== null;
  const awaiting = order.status === "awaiting";
  if (!order.offeredAt && !order.paidAt && !(may && canOffer(order))) return null;

  return (
    <section aria-label="Elfogadás és fizetés" className="flex flex-col gap-3 border-t pt-4">
      {order.offeredAt && order.finalPrice && (
        <p className="text-sm">
          <strong className="tabular-nums">{formatMoney(order.finalPrice)}</strong>, a fizetés után{" "}
          {order.workDays} munkanap.
          <span className="text-muted-foreground block text-xs">
            Elfogadó levél: {formatDate(order.offeredAt)}
            {order.paidAt && ` · kifizetve: ${formatDate(order.paidAt)}`}
          </span>
        </p>
      )}

      {may && awaiting && !open && (
        <Button className={accentButton} disabled={busy} onClick={() => void paid()}>
          {busy ? "Küldés…" : "Megérkezett a fizetés"}
        </Button>
      )}
      {may && awaiting && !open && (
        <p className="text-muted-foreground text-xs">
          A rendelés „Készül” lesz, és a vevő levelet kap, hogy megjött a pénz, és már dolgoztok
          rajta.
        </p>
      )}
      {may && canOffer(order) && !open && (
        <Button
          variant={awaiting ? "outline" : "default"}
          className={awaiting ? undefined : accentButton}
          disabled={busy}
          onClick={() => setOpen(true)}
        >
          {awaiting ? "Elfogadó levél újra, más árral" : "Ár megadása és elfogadás"}
        </Button>
      )}

      {open && (
        <form onSubmit={offer} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="offer-price">Végleges ár (Ft)</Label>
            <Input
              id="offer-price"
              name="price"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              autoFocus
              defaultValue={order.finalPrice ?? order.price?.total ?? ""}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="offer-days">Hány munkanap a fizetés után?</Label>
            <Input
              id="offer-days"
              name="days"
              type="number"
              inputMode="numeric"
              min={1}
              max={90}
              step={1}
              required
              defaultValue={order.workDays ?? 3}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="offer-note">{noteLabel(order, "Személyes üzenet")}</Label>
            <Textarea id="offer-note" name="note" maxLength={2000} />
          </div>
          <p className="text-muted-foreground text-xs">
            A levél ide megy: {order.email}. Benne lesz az ár, a határidő és az utaláshoz szükséges
            adatok.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className={accentButton} disabled={busy}>
              {busy ? "Küldés…" : "Elfogadom, mehet a levél"}
            </Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
              Mégse
            </Button>
          </div>
        </form>
      )}

      {needsInvoice(order) && (
        <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
          <p className="font-semibold">Számlát kell küldened</p>
          <p className="whitespace-pre-line select-all">
            {[...billingLines(order), order.email].join("\n")}
          </p>
          {!order.billing && (
            <p className="text-muted-foreground text-xs">
              A vevő nem adott meg számlázási adatokat, kérd el tőle e-mailben.
            </p>
          )}
          {may && (
            <>
              <InvoiceForm email={order.email} busy={busy} send={sendInvoice} />
              <Button variant="ghost" disabled={busy} onClick={() => void invoice(true)}>
                Már elküldtem máshonnan
              </Button>
            </>
          )}
        </div>
      )}
      {order.invoicedAt && (
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
          Számla elküldve: {formatDate(order.invoicedAt)}
          {may && !again && (
            <>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => setAgain(true)}>
                Küldés újra
              </Button>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => void invoice(false)}>
                Mégsem ment el
              </Button>
            </>
          )}
        </p>
      )}
      {order.invoicedAt && may && again && (
        <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
          <InvoiceForm email={order.email} busy={busy} send={sendInvoice} />
          <Button variant="ghost" disabled={busy} onClick={() => setAgain(false)}>
            Mégse
          </Button>
        </div>
      )}

      {unsent && order.status === "in_progress" && (
        <div role="alert" className="flex flex-col gap-2 text-sm">
          <p className="text-destructive">
            A fizetést elmentettük, de a visszaigazoló levél nem ment el.
          </p>
          <Button variant="outline" disabled={busy} onClick={() => void paid()}>
            Levél újraküldése
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </section>
  );
}

/** A máshol kiállított számla PDF-je; a vevő levélben kapja meg, a rendelés nyelvén. */
function InvoiceForm({
  email,
  busy,
  send,
}: {
  email: string;
  busy: boolean;
  send: (file: File) => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const problem = file && invoiceProblem(file);

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (file && !problem) void send(file);
      }}
    >
      <Label htmlFor="invoice-file">A kiállított számla (PDF)</Label>
      <Input
        id="invoice-file"
        type="file"
        accept="application/pdf,.pdf"
        required
        disabled={busy}
        aria-describedby="invoice-hint"
        aria-invalid={Boolean(problem)}
        className="h-auto py-2"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      {problem && (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      )}
      <Button type="submit" className={accentButton} disabled={busy || !file || Boolean(problem)}>
        {busy ? "Küldés…" : "Számla küldése a vevőnek"}
      </Button>
      <p id="invoice-hint" className="text-muted-foreground text-xs">
        Azonnal megy, külön levélben ide: {email}. A CRM nem őrzi meg, a számlázóban marad meg.
      </p>
    </form>
  );
}
