import { ExternalLinkIcon, MonitorIcon, SmartphoneIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { navigate } from "vike/client/router";
import crmConfig from "@/crm.config";
import { CrmPage } from "@/components/crm/Page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate, t } from "@/src/crm/i18n";
import { matchesQuery } from "@/src/crm/operations";
import { useCrm } from "@/src/crm/store";
import {
  companyFor,
  scoresNote,
  SITECHECKS_ID,
  type SiteCheckRow,
  type SiteChecksData,
  type SiteCheckScores,
} from "../../sitechecks";

const SCORES: [keyof SiteCheckScores, string][] = [
  ["performance", "Teljesítmény"],
  ["accessibility", "Akadálymentesség"],
  ["bestPractices", "Bevált gyak."],
  ["seo", "SEO"],
];

function tone(score: number) {
  if (score >= 90) return "border-emerald-500/40 text-emerald-700 dark:text-emerald-300";
  if (score >= 50) return "border-amber-500/40 text-amber-700 dark:text-amber-300";
  return "border-rose-500/40 text-rose-700 dark:text-rose-300";
}

const timeFmt = new Intl.DateTimeFormat(crmConfig.locale, { hour: "2-digit", minute: "2-digit" });

export default function Page() {
  const { data, store } = useCrm();
  const [query, setQuery] = useState("");
  const items = (data.addons[SITECHECKS_ID] as SiteChecksData | undefined)?.items ?? [];
  const rows = [...items]
    .filter((row) => matchesQuery(query, row.host, row.url))
    .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));

  /** Cég (a weboldallal) + üzlet az első szakaszban, a pontszámokkal a jegyzetben. */
  const addAsLead = (row: SiteCheckRow) => {
    const checked = `${formatDate(row.checkedAt)} ${timeFmt.format(new Date(row.checkedAt))}`;
    const note = `Weboldal-ellenőrzés: ${checked}, ${row.strategy === "mobile" ? "mobil" : "asztali"} – ${scoresNote(row)}`;
    const company = store.create("companies", {
      name: row.host,
      website: row.url,
      email: "",
      phone: "",
      address: "",
      industry: "",
      notes: note,
      custom: {},
    });
    const deal = store.create("deals", {
      title: `${row.host} – weboldal`,
      value: 0,
      stageId: crmConfig.pipeline[0]?.id ?? "lead",
      contactId: null,
      companyId: company.id,
      expectedCloseDate: null,
      closedAt: null,
      notes: note,
      custom: {},
    });
    void navigate(`/deals?id=${encodeURIComponent(deal.id)}`);
  };

  return (
    <CrmPage title="Weboldal-ellenőrzések">
      <p className="text-muted-foreground -mt-3 text-sm">
        A synelweb.hu ingyenes ellenőrzőjével lemért oldalak (az utolsó 300). Csak a cím és a
        pontszámok látszanak, a látogatóról nincs adat. Egy kattintással felveheted érdeklődőként.
      </p>
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("common.search")}
        aria-label={t("common.search")}
        className="sm:max-w-xs"
      />
      {rows.length === 0 ? (
        <Card className="text-muted-foreground text-sm">
          {query ? t("common.noResults") : "Még nem futott weboldal-ellenőrzés."}
        </Card>
      ) : (
        <Card className="gap-0 p-0">
          <ul className="divide-y">
            {rows.map((row) => {
              const company = companyFor(data, row);
              const Device = row.strategy === "mobile" ? SmartphoneIcon : MonitorIcon;
              return (
                <li
                  key={row.id}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <a
                        href={row.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium break-all hover:underline"
                      >
                        {row.host}
                        <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
                      </a>
                      <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                        <Device className="size-3.5" aria-hidden />
                        {row.strategy === "mobile" ? "Mobil" : "Asztali"} ·{" "}
                        <time dateTime={row.checkedAt}>
                          {formatDate(row.checkedAt)} {timeFmt.format(new Date(row.checkedAt))}
                        </time>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SCORES.map(([key, label]) => {
                        const score = row.scores?.[key];
                        return typeof score === "number" ? (
                          <Badge key={key} variant="outline" className={tone(score)}>
                            {label} {score}
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  </div>
                  {company ? (
                    <Button asChild variant="outline" size="sm" className="self-start sm:self-auto">
                      <a href={`/companies?id=${encodeURIComponent(company.id)}`}>
                        Már a CRM-ben: {company.name}
                      </a>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className="self-start sm:self-auto"
                      onClick={() => addAsLead(row)}
                    >
                      <UserPlusIcon /> Felvétel érdeklődőként
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </CrmPage>
  );
}
