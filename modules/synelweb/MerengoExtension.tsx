import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { accentButton } from "@/components/crm/Page";
import { formatDate } from "@/src/crm/i18n";
import { ApiError, getApiClient } from "@/src/crm/remote";
import { EXTENSION_PER_YEAR, extendedUntil, noteLabel, type MerengoOrder } from "./merengo";

/** Az átadott emlék meghosszabbítása, miután a díját megbeszéltük és megérkezett. */
export function MerengoExtension({
  order,
  onChanged,
}: {
  order: MerengoOrder;
  onChanged: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [years, setYears] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const api = getApiClient();
  const until = order.onlineUntil;
  if (!api || !until) return null;

  const extend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { sent } = await api.merengoExtend(order.id.replace("mo-", ""), {
        years,
        price: Number(data.get("price")),
        note: String(data.get("note")).trim(),
        until,
      });
      setOpen(false);
      if (!sent) setError("Meghosszabbítottuk, de a levél nem ment el. Írd meg a vevőnek kézzel!");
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

  return (
    <section aria-label="Hosszabbítás" className="flex flex-col gap-3">
      {open ? (
        <form onSubmit={(event) => void extend(event)} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="extension-years">Mennyivel?</Label>
            <NativeSelect
              id="extension-years"
              value={years}
              onChange={(event) => setYears(Number(event.target.value))}
            >
              {[1, 2, 3, 5].map((count) => (
                <option key={count} value={count}>
                  {count} év
                </option>
              ))}
            </NativeSelect>
            <p className="text-sm">Az új lejárat: {formatDate(extendedUntil(until, years))}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="extension-price">Mennyit fizetett érte? (Ft)</Label>
            <Input
              key={years}
              id="extension-price"
              name="price"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              required
              defaultValue={years * EXTENSION_PER_YEAR}
            />
            <p className="text-muted-foreground text-xs">
              Ingyenesnél 0. A levélben nem szerepel, az üzlethez jegyezzük fel.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="extension-note">{noteLabel(order, "Személyes üzenet")}</Label>
            <Textarea id="extension-note" name="note" maxLength={2000} />
          </div>
          <p className="text-muted-foreground text-xs">
            A levél az új dátummal ide megy: {order.email}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className={accentButton} disabled={busy}>
              {busy ? "Küldés…" : "Meghosszabbítom"}
            </Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setOpen(false)}>
              Mégse
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" className="self-start" onClick={() => setOpen(true)}>
          Hosszabbítás
        </Button>
      )}
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
