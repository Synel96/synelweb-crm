import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/input";
import { formatMoney } from "@/src/crm/i18n";
import { ApiError, getApiClient } from "@/src/crm/remote";
import { needsInvoice, noteLabel, type MerengoOrder } from "./merengo";

/** A rendelés végleges törlése a képekkel együtt; a vevő levelet kap róla. */
export function MerengoDelete({
  order,
  onDeleted,
}: {
  order: MerengoOrder;
  onDeleted: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [unsent, setUnsent] = useState(false);
  const api = getApiClient();
  // Az átadott emlék még elérhető, a szerver sem engedi törölni.
  if (!api || order.status === "delivered") return null;

  const remove = async (letter: boolean) => {
    setBusy(true);
    setError("");
    try {
      await api.merengoDelete(order.id.replace("mo-", ""), { note: note.trim(), letter });
      await onDeleted();
    } catch (err) {
      const known = err instanceof ApiError && err.status >= 400 && !err.message.startsWith("HTTP");
      setUnsent(known && err.status === 502);
      setError(known ? err.message : "Nem sikerült elérni a szervert. Próbáld újra!");
      setBusy(false);
    }
  };

  if (!open)
    return (
      <Button variant="ghost" className="text-destructive self-start" onClick={() => setOpen(true)}>
        <Trash2Icon aria-hidden />
        Rendelés törlése
      </Button>
    );

  return (
    <section aria-label="Rendelés törlése" className="flex flex-col gap-3 border-t pt-4 text-sm">
      <p className="font-semibold">Biztosan törlöd? ({order.number})</p>
      <p>
        A képek, a zenék és a szövegek is végleg törlődnek, nem lehet visszahozni őket. A hozzá
        tartozó üzlet megmarad.
      </p>
      {order.paidAt && (
        <p className="text-destructive">
          Ezt már kifizették{order.finalPrice ? `: ${formatMoney(order.finalPrice)}` : ""}. A pénzt
          neked kell visszautalnod, a levél azt írja, hogy erről külön írsz.
          {needsInvoice(order) && " A számlázási adatokat is mentsd el, mert törlődnek."}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="delete-note">{noteLabel(order, "Üzenet a vevőnek")}</Label>
        <Textarea
          id="delete-note"
          value={note}
          maxLength={2000}
          onChange={(event) => setNote(event.target.value)}
        />
        <p className="text-muted-foreground text-xs">A levél ide megy: {order.email}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" disabled={busy} onClick={() => void remove(true)}>
          {busy ? "Törlés…" : "Törlöm, mehet a levél"}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
          Mégse
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {unsent && (
        <Button
          variant="outline"
          className="self-start"
          disabled={busy}
          onClick={() => void remove(false)}
        >
          Törlés levél nélkül
        </Button>
      )}
    </section>
  );
}
