import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { accentButton } from "@/components/crm/Page";
import { getApiClient } from "@/src/crm/remote";
import { fileSummary, type MerengoOrder } from "./merengo";

/** Minden, ami a munkához kell: egyben letölthető, a leírás másolható is. */
export function MerengoPackage({ order }: { order: MerengoOrder }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const api = getApiClient();
  if (!api) return null;
  const id = order.id.replace("mo-", "");

  const copy = async () => {
    setCopied(false);
    setError(false);
    try {
      await navigator.clipboard.writeText(await api.merengoBrief(id));
      setCopied(true);
    } catch {
      setError(true);
    }
  };

  return (
    <Card role="region" aria-label="Az elkészítéshez" className="gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Az elkészítéshez</h2>
        <p className="text-muted-foreground text-sm">
          {order.files.length ? fileSummary(order.files) : "Nincsenek fájlok, csak a leírás."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild className={accentButton}>
          <a href={api.merengoPackage(id)}>
            <DownloadIcon aria-hidden /> Minden letöltése (ZIP)
          </a>
        </Button>
        <Button variant="outline" onClick={() => void copy()}>
          {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          <span aria-live="polite">{copied ? "Leírás másolva" : "Leírás másolása"}</span>
        </Button>
      </div>
      <p className="text-muted-foreground max-w-[65ch] text-sm">
        A ZIP-ben minden helyszínnek, embernek és állatnak külön mappája van, benne az eredeti
        képekkel és zenékkel. A képek neve az, amit a vevő írt róluk. Mellettük a leiras.txt a
        történetekkel, a feliratokkal és a levéllel.
      </p>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          Nem sikerült a másolás. Próbáld újra!
        </p>
      )}
    </Card>
  );
}
