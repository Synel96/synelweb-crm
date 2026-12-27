import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getApiClient } from "@/src/crm/remote";
import type { MerengoOrder } from "./merengo";

/** Az ajándék jelszava: csillagozva, és csak gombnyomásra kérjük le a szerverről. */
export function MerengoPassword({ order }: { order: MerengoOrder }) {
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const api = getApiClient();
  if (!api) return null;

  const run = async (action: () => Promise<void>, failed: string) => {
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      await action();
    } catch {
      setError(failed);
    } finally {
      setBusy(false);
    }
  };
  const load = async (renew = false) => {
    if (password && !renew) return password;
    const fresh = await api.merengoPassword(order.id.replace("mo-", ""), renew);
    setPassword(fresh);
    return fresh;
  };
  const show = () =>
    run(async () => {
      await load();
      setShown(true);
    }, "A jelszót nem sikerült lekérni. Próbáld újra!");
  const copy = () =>
    run(async () => {
      await navigator.clipboard.writeText(await load());
      setCopied(true);
    }, "Nem sikerült a másolás. Mutasd meg a jelszót, és jelöld ki!");
  const renew = () =>
    run(async () => {
      await load(true);
      setShown(true);
      setAsking(false);
    }, "Az új jelszó nem készült el. Próbáld újra!");

  return (
    <section aria-label="Az ajándék jelszava" className="flex flex-col gap-3 border-t pt-4">
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">
          <p className="text-muted-foreground text-xs">Az ajándék jelszava</p>
          <p className="font-medium break-words" aria-live="polite">
            {shown ? (
              <span className="select-all">{password}</span>
            ) : (
              <>
                <span aria-hidden>••••••••••</span>
                <span className="sr-only">Elrejtve</span>
              </>
            )}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          disabled={busy}
          aria-label={shown ? "Jelszó elrejtése" : "Jelszó megmutatása"}
          onClick={() => (shown ? setShown(false) : void show())}
        >
          {shown ? <EyeOffIcon /> : <EyeIcon />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          disabled={busy}
          aria-label={copied ? "Jelszó kimásolva" : "Jelszó másolása"}
          onClick={() => void copy()}
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </Button>
      </div>

      {asking ? (
        <div className="flex flex-col gap-2 text-sm">
          <p>A mostani jelszó azonnal érvénytelen lesz, az újat neked kell elküldened a vevőnek.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" disabled={busy} onClick={() => void renew()}>
              {busy ? "Készül…" : "Új jelszót kérek"}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={() => setAsking(false)}>
              Mégse
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          className="self-start"
          disabled={busy}
          onClick={() => setAsking(true)}
        >
          Új jelszó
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
