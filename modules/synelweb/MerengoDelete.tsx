import { Trash2Icon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatMoney } from "@/src/crm/i18n";
import { ApiError, getApiClient } from "@/src/crm/remote";
import { useCrm } from "@/src/crm/store";
import { needsInvoice, noteLabel, type MerengoOrder } from "./merengo";

/**
 * A rendelés végleges törlése a képekkel együtt, rákérdezéssel; a vevő kaphat
 * róla levelet. Az üzlete is törölhető vele, hogy az ára ne maradjon az
 * összegzésekben.
 */
export function MerengoDelete({
  order,
  compact = false,
  onDeleted,
}: {
  order: MerengoOrder;
  /** A listában csak ikon. */
  compact?: boolean;
  onDeleted: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [letter, setLetter] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data, store } = useCrm();
  const deal = data.deals.find(({ id }) => id === order.dealId);
  // Az átadott emlék ára valódi bevétel: annál külön kell kérni.
  const [withDeal, setWithDeal] = useState(order.status !== "delivered");
  const api = getApiClient();
  if (!api) return null;
  // Az átadott emlékről nem megy levél: az azt írná, hogy nem készítjük el.
  const delivered = order.status === "delivered";

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await api.merengoDelete(order.id.replace("mo-", ""), {
        note: note.trim(),
        letter: letter && !delivered,
        delivered,
      });
      await onDeleted();
      // Csak a frissítés után: a szerver a törléskor még írt az üzletbe.
      if (deal && withDeal) store.remove("deals", deal.id);
    } catch (err) {
      const known = err instanceof ApiError && err.status >= 400 && !err.message.startsWith("HTTP");
      setError(known ? err.message : "Nem sikerült elérni a szervert. Próbáld újra!");
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size={compact ? "icon" : "default"}
        className="text-destructive"
        aria-label={compact ? `Törlés: ${order.number}, ${order.name}` : undefined}
        onClick={() => setOpen(true)}
      >
        <Trash2Icon aria-hidden />
        {!compact && "Rendelés törlése"}
      </Button>
      <Sheet open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <SheetContent className="w-full overflow-y-auto p-6">
          <SheetHeader className="p-0 pr-8">
            <SheetTitle className="text-lg">Biztosan törlöd?</SheetTitle>
            <SheetDescription>
              {order.number} · {order.name}
            </SheetDescription>
          </SheetHeader>
          <p>
            <strong>Ez nem vonható vissza.</strong> A képek, a zenék és a szövegek is végleg
            törlődnek.
          </p>
          {delivered && (
            <p className="text-destructive">
              Ez az emlék már a vevőnél van. A törlés után nála sem nyílik meg többé, és erről nem
              kap levelet.
            </p>
          )}
          {order.paidAt && (
            <p className="text-destructive">
              Ezt már kifizették{order.finalPrice ? `: ${formatMoney(order.finalPrice)}` : ""}. Ha
              visszajár a pénz, neked kell visszautalnod.
              {needsInvoice(order) && " A számlázási adatokat is mentsd el, mert törlődnek."}
            </p>
          )}
          {deal && (
            <label className="flex items-start gap-3 py-1">
              <input
                type="checkbox"
                checked={withDeal}
                onChange={(event) => setWithDeal(event.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-(--crm-accent)"
              />
              <span>
                Az üzletet is töröljük: {formatMoney(deal.value)}
                <span className="text-muted-foreground block text-xs">
                  Így az ára kikerül az összegzésekből. Valódi bevételnél hagyd üresen.
                </span>
              </span>
            </label>
          )}
          {!delivered && (
            <label className="flex items-start gap-3 py-1">
              <input
                type="checkbox"
                checked={letter}
                onChange={(event) => setLetter(event.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-(--crm-accent)"
              />
              <span>
                A vevő kapjon levelet a törlésről
                <span className="text-muted-foreground block text-xs break-all">{order.email}</span>
                <span className="text-muted-foreground block text-xs">
                  Tesztrendelésnél vedd ki a pipát.
                </span>
              </span>
            </label>
          )}
          {!delivered && letter && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="delete-note">{noteLabel(order, "Üzenet a vevőnek")}</Label>
              <Textarea
                id="delete-note"
                value={note}
                maxLength={2000}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" disabled={busy} onClick={() => void remove()}>
              {busy ? "Törlés…" : "Igen, végleg törlöm"}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              Mégse
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
