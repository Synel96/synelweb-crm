import { DownloadIcon, ExternalLinkIcon } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { accentButton } from "@/components/crm/Page";
import { formatDateTime } from "@/src/crm/i18n";
import { ApiError, getApiClient, type MerengoGiftState } from "@/src/crm/remote";
import { needsInvoice, type MerengoOrder } from "./merengo";

const messageOf = (err: unknown) =>
  err instanceof ApiError && err.status >= 400 && !err.message.startsWith("HTTP")
    ? err.message
    : "Nem sikerült elérni a szervert. Próbáld újra!";

/** A kész emlék: a linkje, a belőle készült QR-kártya, és az átadás a vevőnek levélben. */
export function MerengoGift({
  order,
  onChanged,
}: {
  order: MerengoOrder;
  onChanged: () => Promise<void>;
}) {
  const [gift, setGift] = useState<MerengoGiftState | null>(null);
  const [error, setError] = useState("");
  const api = getApiClient();
  const id = order.id.replace("mo-", "");
  const deliver = async (note: string) => {
    await api!.merengoDeliver(id, note);
    setGift(await api!.merengoGift(id));
    await onChanged();
  };

  useEffect(() => {
    let gone = false;
    getApiClient()
      ?.merengoGift(id)
      .then((loaded) => !gone && setGift(loaded))
      .catch((err: unknown) => !gone && setError(messageOf(err)));
    return () => {
      gone = true;
    };
  }, [id]);

  if (!api) return null;
  return (
    <Card role="region" aria-label="A kész emlék" className="gap-6">
      <h2 className="text-lg font-semibold">A kész emlék</h2>
      {needsInvoice(order) && (
        <p role="status" className="text-destructive text-sm">
          A számlát még nem küldted el a vevőnek. A „Számlát kell küldened” résznél töltheted fel.
        </p>
      )}
      {gift ? (
        <>
          <LinkForm
            // Saved, it shows the address in the language of the order.
            key={gift.link}
            gift={gift}
            email={order.email}
            save={async (link, finished) => {
              setError("");
              setGift(await api.merengoSaveGift(id, link));
              // A link már mentve van, ezért ennek a hibája itt látszik, nem az űrlapban.
              if (finished) await deliver("").catch((err: unknown) => setError(messageOf(err)));
            }}
          />
          {gift.link && (
            <Handover
              order={order}
              gift={gift}
              // Más link, más QR-kód: ne a régi képet mutassa.
              card={`${api.merengoCard(id)}?${encodeURIComponent(gift.url)}`}
              deliver={deliver}
            />
          )}
        </>
      ) : (
        !error && <p className="text-muted-foreground">Betöltés…</p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </Card>
  );
}

function LinkForm({
  gift,
  email,
  save,
}: {
  gift: MerengoGiftState;
  email: string;
  /** `finished`: rögtön megy is a vevőnek. */
  save: (link: string, finished: boolean) => Promise<void>;
}) {
  const [link, setLink] = useState(gift.link);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    setBusy(true);
    setError("");
    try {
      await save(link.trim(), button?.value === "finished");
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-2">
      <Label htmlFor="gift-link">A kész emlék linkje</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="gift-link"
          required
          autoComplete="off"
          spellCheck={false}
          placeholder="https://merengo.eu/ajandek/m-1007-x7k2#…"
          className="min-w-60 flex-1"
          aria-describedby="gift-link-hint"
          value={link}
          onChange={(event) => setLink(event.target.value)}
        />
        {gift.link && (
          <Button type="submit" variant="outline" disabled={busy || link.trim() === gift.link}>
            {busy ? "Ellenőrzés…" : "Mentés"}
          </Button>
        )}
      </div>
      <p id="gift-link-hint" className="text-muted-foreground max-w-[65ch] text-sm">
        A teljes linket illeszd be. A # utáni rész a titkos kulcs, ezért így ne küldd el senkinek: a
        vevő a levélben a kulcs nélküli linket kapja.
      </p>
      {!gift.link && (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            {/* Az első a sorban: Enterre ez történik, levél csak a gombra megy. */}
            <Button type="submit" variant="outline" disabled={busy}>
              Mentem, előbb megnézem
            </Button>
            <Button type="submit" value="finished" className={accentButton} disabled={busy}>
              {busy ? "Folyamatban…" : "A munka elkészült, küldöm"}
            </Button>
          </div>
          <p className="text-muted-foreground max-w-[65ch] text-sm">
            A küldéskor elkészül a jelszó és a QR-kártya, levélben megy ide: {email}, és a rendelés
            „Átadva” lesz.
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

function Handover({
  order,
  gift,
  card,
  deliver,
}: {
  order: MerengoOrder;
  gift: MerengoGiftState;
  card: string;
  deliver: (note: string) => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const note = String(new FormData(event.currentTarget).get("note")).trim();
    setBusy(true);
    setError("");
    try {
      await deliver(note);
      setAsking(false);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Átadás" className="flex flex-wrap items-start gap-6 border-t pt-6">
      <div className="flex w-36 flex-col gap-2">
        <img src={card} alt="A vevő QR-kártyája" className="w-full rounded-lg" />
        <Button asChild variant="outline" size="sm">
          <a href={card} download={`merengo-qr-${order.number}.png`}>
            <DownloadIcon /> Letöltés
          </a>
        </Button>
      </div>
      <div className="flex min-w-60 flex-1 flex-col gap-3">
        <h3 className="font-semibold">Átadás</h3>
        {gift.sentAt && <p role="status">A vevő megkapta: {formatDateTime(gift.sentAt)}</p>}
        {asking ? (
          <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
            <p className="text-sm">
              Levél megy ide: {order.email}. Benne van az emlék linkje, a jelszó és a QR-kártya.
              {!gift.sentAt && " A rendelés átadott lesz, és mától számít a két év."}
            </p>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gift-note">Személyes üzenet (nem kötelező)</Label>
              <Textarea id="gift-note" name="note" maxLength={2000} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" className={accentButton} disabled={busy}>
                {busy ? "Küldés…" : "Elküldöm"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setAsking(false)}
              >
                Mégse
              </Button>
            </div>
          </form>
        ) : (
          <>
            {!gift.sentAt && (
              <p className="text-muted-foreground text-sm">
                Előbb nyisd meg, és nézd végig telefonon is. A jelszót „Az ajándék jelszava” résznél
                találod.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <a href={gift.url} target="_blank" rel="noreferrer">
                  <ExternalLinkIcon /> Megnyitás
                </a>
              </Button>
              <Button
                className={gift.sentAt ? "" : accentButton}
                variant={gift.sentAt ? "outline" : "default"}
                onClick={() => setAsking(true)}
              >
                {gift.sentAt ? "Levél újraküldése" : "A munka elkészült, küldöm"}
              </Button>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
