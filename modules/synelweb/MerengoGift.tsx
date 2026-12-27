import { DownloadIcon, ExternalLinkIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label, NativeSelect, Textarea } from "@/components/ui/input";
import { accentButton } from "@/components/crm/Page";
import { formatDateTime } from "@/src/crm/i18n";
import { ApiError, getApiClient, type MerengoGiftState } from "@/src/crm/remote";
import {
  GIFT_PLACES,
  GIFT_SCENES,
  MAX_POLAROIDS,
  modelName,
  readNames,
  SCENES_WITH_NAMES,
  type MerengoOrder,
} from "./merengo";

const messageOf = (err: unknown) =>
  err instanceof ApiError && err.status >= 400 && !err.message.startsWith("HTTP")
    ? err.message
    : "Nem sikerült elérni a szervert. Próbáld újra!";

/** A kész ajándék: összeállítás a rendelésből, majd átadás a vevőnek levélben. */
export function MerengoGift({
  order,
  onChanged,
}: {
  order: MerengoOrder;
  onChanged: () => Promise<void>;
}) {
  const [gift, setGift] = useState<MerengoGiftState | null>(null);
  const [changed, setChanged] = useState(false);
  const [error, setError] = useState("");
  const api = getApiClient();
  const id = order.id.replace("mo-", "");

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
    <Card role="region" aria-label="Az ajándék" className="gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Az ajándék</h2>
        {gift?.saved && (
          <Button asChild variant="outline">
            <a href={gift.url} target="_blank" rel="noreferrer">
              <ExternalLinkIcon /> Megnyitás
            </a>
          </Button>
        )}
      </div>
      {gift ? (
        <>
          <Contents
            order={order}
            gift={gift}
            onEdit={() => setChanged(true)}
            save={async (content) => {
              setGift(await api.merengoSaveGift(id, content));
              setChanged(false);
            }}
          />
          <Models
            gift={gift}
            upload={(name, file) => api.merengoUploadModel(id, name, file)}
            remove={(file) => api.merengoRemoveModel(id, file)}
            reload={async () => {
              const { files } = await api.merengoGift(id);
              setGift((now) => now && { ...now, files });
            }}
          />
          <Handover
            order={order}
            gift={gift}
            changed={changed}
            card={api.merengoCard(id)}
            deliver={async (note) => {
              await api.merengoDeliver(id, note);
              setGift(await api.merengoGift(id));
              await onChanged();
            }}
          />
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

function Contents({
  order,
  gift,
  onEdit,
  save,
}: {
  order: MerengoOrder;
  gift: MerengoGiftState;
  onEdit: () => void;
  save: (content: MerengoGiftState["content"]) => Promise<void>;
}) {
  const [content, setContent] = useState(gift.content);
  const [names, setNames] = useState(gift.content.names.join(", "));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const change = (part: Partial<typeof content>) => {
    setMessage(null);
    onEdit();
    setContent((now) => ({ ...now, ...part }));
  };
  const images = order.files.filter(({ kind }) => kind !== "audio");
  const full = content.photos.length >= MAX_POLAROIDS;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await save({ ...content, names: readNames(names) });
      setMessage({ ok: true, text: "Elmentve." });
    } catch (err) {
      setMessage({ ok: false, text: messageOf(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <SceneSelect
          id="gift-scene"
          label="Fő helyszín"
          ready={GIFT_SCENES}
          value={content.scene}
          onChange={(scene) => change({ scene })}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="gift-title">Felirat a fő helyszín felett</Label>
          <Input
            id="gift-title"
            required
            maxLength={40}
            value={content.title}
            onChange={(event) => change({ title: event.target.value })}
          />
        </div>
        {SCENES_WITH_NAMES[content.scene] && (
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="gift-names">{SCENES_WITH_NAMES[content.scene]}</Label>
            <Input
              id="gift-names"
              value={names}
              onChange={(event) => {
                change({});
                setNames(event.target.value);
              }}
            />
          </div>
        )}
      </div>

      {content.places.map((place, i) => (
        <div key={i} className="grid gap-4 sm:grid-cols-2">
          <SceneSelect
            id={`gift-place-${i}`}
            label={`${i + 1}. helyszín`}
            ready={GIFT_PLACES}
            value={place.place}
            onChange={(id) =>
              change({ places: content.places.map((p, k) => (k === i ? { ...p, place: id } : p)) })
            }
          />
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`gift-place-title-${i}`}>Felirat felette</Label>
            <Input
              id={`gift-place-title-${i}`}
              required
              maxLength={40}
              value={place.title}
              onChange={(event) =>
                change({
                  places: content.places.map((p, k) =>
                    k === i ? { ...p, title: event.target.value } : p
                  ),
                })
              }
            />
          </div>
        </div>
      ))}

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-medium">
          Polaroidok ({content.photos.length}/{MAX_POLAROIDS})
        </legend>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 2xl:grid-cols-4">
          {images.map((file) => {
            const chosen = content.photos.find((photo) => photo.file === file.id);
            const name = file.note || file.name;
            return (
              <li key={file.id} className="flex min-w-0 flex-col gap-2">
                <label className="has-focus-visible:ring-ring/50 relative block cursor-pointer rounded-lg has-focus-visible:ring-3">
                  <input
                    type="checkbox"
                    className="absolute top-2 left-2 z-10 size-6 accent-(--crm-accent)"
                    aria-label={`Kerüljön ki: ${name}`}
                    checked={Boolean(chosen)}
                    disabled={!chosen && full}
                    onChange={() =>
                      change({
                        photos: chosen
                          ? content.photos.filter((photo) => photo !== chosen)
                          : [...content.photos, { file: file.id, caption: file.note }],
                      })
                    }
                  />
                  <img
                    src={getApiClient()?.merengoPreview(file.id)}
                    alt=""
                    loading="lazy"
                    className={`bg-muted aspect-square w-full rounded-lg border object-cover ${chosen ? "" : "opacity-50"}`}
                  />
                </label>
                {chosen && (
                  <Input
                    aria-label={`Képaláírás: ${name}`}
                    placeholder="Képaláírás"
                    maxLength={300}
                    value={chosen.caption}
                    onChange={(event) =>
                      change({
                        photos: content.photos.map((photo) =>
                          photo === chosen ? { ...photo, caption: event.target.value } : photo
                        ),
                      })
                    }
                  />
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gift-letter">A levél (üresen hagyva nem lesz benne)</Label>
        <Textarea
          id="gift-letter"
          rows={7}
          maxLength={5000}
          value={content.letter}
          onChange={(event) => change({ letter: event.target.value })}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className={accentButton} disabled={busy}>
          {busy ? "Mentés…" : "Mentés"}
        </Button>
        {message && (
          <p
            role={message.ok ? "status" : "alert"}
            className={message.ok ? "" : "text-destructive"}
          >
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}

/** Egy kész 3D jelenet, vagy a rendeléshez külön épített neve. */
function SceneSelect({
  id,
  label,
  ready,
  value,
  onChange,
}: {
  id: string;
  label: string;
  ready: Record<string, string>;
  value: string;
  onChange: (value: string) => void;
}) {
  const [own, setOwn] = useState(value !== "" && !(value in ready));
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        value={own ? "own" : value}
        onChange={(event) => {
          const chosen = event.target.value;
          setOwn(chosen === "own");
          onChange(chosen === "own" ? "" : chosen);
        }}
      >
        <option value="">Válassz 3D jelenetet</option>
        {Object.entries(ready).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
        <option value="own">Külön ehhez készült</option>
      </NativeSelect>
      {own && (
        <Input
          aria-label={`${label}: a külön készült jelenet neve`}
          placeholder="A jelenet neve a kódban"
          pattern="[a-z0-9\-]+"
          maxLength={40}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  );
}

/** A csak ehhez a rendeléshez készült 3D fájlok; az oldalon a jelszó mögött maradnak. */
function Models({
  gift,
  upload,
  remove,
  reload,
}: {
  gift: MerengoGiftState;
  upload: (name: string, file: File) => Promise<void>;
  remove: (id: number) => Promise<unknown>;
  reload: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(messageOf(err));
    }
    await reload().catch((err: unknown) => setError(messageOf(err)));
    setBusy(false);
  };
  const send = (files: File[]) => {
    const wrong = files.find((file) => !modelName(file.name));
    if (wrong) {
      setError(
        `${wrong.name}: a név csak ékezet nélküli kisbetű, szám és kötőjel lehet, a vége .glb.`
      );
      return;
    }
    void run(async () => {
      for (const file of files) await upload(modelName(file.name)!, file);
    });
  };

  return (
    <section aria-label="3D fájlok" className="flex flex-col gap-3 border-t pt-6">
      <h3 className="font-semibold">3D fájlok</h3>
      <p className="text-muted-foreground max-w-[65ch] text-sm">
        A csak ehhez a rendeléshez készült alakok (.glb, darabja legfeljebb 10 MB). Az ajándék
        oldalán csak a jelszó után töltődnek be. Azonos néven feltöltve lecseréli a régit.
      </p>
      {gift.files.length > 0 && (
        <ul className="flex flex-col gap-1">
          {gift.files.map(({ id, name, size }) => (
            <li key={id} className="flex items-center justify-between gap-3">
              <span className="min-w-0 break-words">
                {name}.glb{" "}
                <span className="text-muted-foreground text-sm">
                  {(size / 1024 / 1024).toLocaleString("hu-HU", { maximumFractionDigits: 1 })} MB
                </span>
              </span>
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                aria-label={`Törlés: ${name}.glb`}
                onClick={() => {
                  if (window.confirm(`Törlöd ezt: ${name}.glb? Az ajándékból azonnal eltűnik.`))
                    void run(async () => void (await remove(id)));
                }}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="gift-models">{busy ? "Dolgozunk rajta…" : "Fájl hozzáadása"}</Label>
        <Input
          id="gift-models"
          type="file"
          accept=".glb"
          multiple
          disabled={busy}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            if (files.length) send(files);
          }}
        />
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </section>
  );
}

function Handover({
  order,
  gift,
  changed,
  card,
  deliver,
}: {
  order: MerengoOrder;
  gift: MerengoGiftState;
  /** Van benne, ami még nincs elmentve. */
  changed: boolean;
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
        <img src={card} alt="Az ajándék QR-kártyája" loading="lazy" className="w-full rounded-lg" />
        <Button asChild variant="outline" size="sm">
          <a href={card} download={`merengo-qr-${order.number}.png`}>
            <DownloadIcon /> Letöltés
          </a>
        </Button>
      </div>
      <div className="flex min-w-60 flex-1 flex-col gap-3">
        <h3 className="font-semibold">Átadás</h3>
        {gift.sentAt && <p role="status">A vevő megkapta: {formatDateTime(gift.sentAt)}</p>}
        {changed || gift.missing ? (
          <p>{changed ? "Előbb mentsd el a módosításokat." : gift.missing}</p>
        ) : asking ? (
          <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
            <p className="text-sm">
              Levél megy ide: {order.email}. Benne van az ajándék címe, a jelszó és a QR-kártya.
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
                Előbb nyisd meg, és nézd végig telefonon is. A jelszót a jobb oldalon találod.
              </p>
            )}
            <Button
              className={`self-start ${gift.sentAt ? "" : accentButton}`}
              variant={gift.sentAt ? "outline" : "default"}
              onClick={() => setAsking(true)}
            >
              {gift.sentAt ? "Levél újraküldése" : "Átadás a vevőnek"}
            </Button>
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
