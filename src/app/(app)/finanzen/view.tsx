"use client";

import { useState } from "react";
import clsx from "clsx";
import { useDemoState } from "@/lib/store";
import { Button, Card, Chip, Field, Input, PageHeader, Segmented, Stat } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { balance } from "@/lib/selectors";
import { formatDate, formatEUR, formatSignedEUR, parseISO } from "@/lib/format";
import type { Invoice, Transaction } from "@/lib/types";

function InvoiceDetail({ inv, onClose }: { inv: Invoice | null; onClose: () => void }) {
  const toast = useToast();
  if (!inv) return null;
  return (
    <Sheet open onClose={onClose} title={`${inv.title} ${inv.no}`} description={`vom ${formatDate(parseISO(inv.date))}`}>
      <ul className="-mx-5 -mt-4 divide-y divide-border border-b border-border text-sm sm:-mx-6">
        {inv.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-4 px-5 py-2 sm:px-6">
            <span className="text-muted">{l.text}</span>
            <span className="tnum shrink-0">{formatEUR(l.amount)}</span>
          </li>
        ))}
        <li className="flex justify-between px-5 py-2.5 font-semibold sm:px-6">
          <span>Gesamt</span>
          <span className="tnum">{formatEUR(inv.amount)}</span>
        </li>
      </ul>
      <p className="mt-3 text-sm text-muted">
        {inv.status === "bezahlt" ? "Per SEPA-Lastschrift beglichen." : "Wird in den nächsten Tagen per SEPA-Lastschrift eingezogen."}
      </p>
      <Button variant="secondary" className="mt-4" onClick={() => toast("PDF-Download ist in der Demo nicht verfügbar.", "error")}>
        PDF herunterladen
      </Button>
    </Sheet>
  );
}

function TopUpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { topUp } = useDemoState();
  const toast = useToast();
  const [amount, setAmount] = useState("500");
  return (
    <Sheet open={open} onClose={onClose} title="Akontozahlung" description="Vorauszahlung, zum Beispiel für den Prüfungsflug">
      <div className="space-y-4 pb-2">
        <div className="flex flex-wrap gap-2">
          {["250", "500", "1000"].map((a) => (
            <Chip key={a} active={amount === a} onClick={() => setAmount(a)}>
              {formatEUR(Number(a))}
            </Chip>
          ))}
        </div>
        <Field label="Betrag in EUR">
          <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} />
        </Field>
        <p className="text-sm text-muted">Der Betrag wird per SEPA-Lastschrift vom hinterlegten Konto eingezogen.</p>
        <Button
          size="lg"
          disabled={!Number(amount)}
          onClick={() => {
            topUp(Number(amount));
            toast(`${formatEUR(Number(amount))} Akontozahlung beauftragt`);
            onClose();
          }}
        >
          Lastschrift beauftragen
        </Button>
      </div>
    </Sheet>
  );
}

const th = "px-4 py-2 text-left text-xs font-medium text-muted whitespace-nowrap";
const td = "px-4 py-2.5 text-sm";

export function FinanceView() {
  const { state } = useDemoState();
  const [tab, setTab] = useState<"konto" | "rechnungen">("konto");
  const [account, setAccount] = useState<Transaction["account"]>("Personenkonto");
  const [inv, setInv] = useState<Invoice | null>(null);
  const [topUp, setTopUp] = useState(false);

  const bal = balance(state);
  const akonto = balance(state, "Akontozahlung");
  const tx = state.transactions.filter((t) => t.account === account);
  // laufender Saldo (älteste zuerst berechnen)
  const running = new Map<string, number>();
  [...tx].reverse().reduce((s, t) => {
    const v = Math.round((s + t.amount) * 100) / 100;
    running.set(t.id, v);
    return v;
  }, 0);
  const year = new Date().getFullYear();
  const spent = state.invoices.filter((i) => i.date.startsWith(String(year))).reduce((s, i) => s + i.amount, 0);
  const open = state.invoices.filter((i) => i.status === "offen");

  return (
    <div>
      <PageHeader
        title="Finanzen"
        actions={
          <Button variant="secondary" onClick={() => setTopUp(true)}>
            Akontozahlung leisten
          </Button>
        }
      />

      <Card className="mb-4 grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-3 md:grid-cols-4">
        <Stat label="Personenkonto" value={<span className={clsx(bal < 0 && "text-danger")}>{formatEUR(bal)}</span>} />
        <Stat label="Akontozahlung" value={formatEUR(akonto)} />
        <Stat label="Offene Lastschriften" value={formatEUR(open.reduce((s, i) => s + i.amount, 0))} sub={open.length ? `${open.length} Abrechnung${open.length > 1 ? "en" : ""}` : "keine"} />
        <Stat label={`Abgerechnet ${year}`} value={formatEUR(spent)} sub={`${state.invoices.length} Abrechnungen`} />
      </Card>

      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Segmented
          label="Bereich"
          value={tab}
          onChange={setTab}
          options={[
            { value: "konto", label: "Kontoauszug" },
            { value: "rechnungen", label: "Abrechnungen" },
          ]}
        />
        {tab === "konto" && (
          <div className="flex gap-1.5">
            {(["Personenkonto", "Akontozahlung"] as const).map((a) => (
              <Chip key={a} active={account === a} onClick={() => setAccount(a)}>
                {a}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {tab === "konto" ? (
        <Card className="overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-border bg-surface-2">
              <tr>
                <th className={th}>Datum</th>
                <th className={th}>Buchung</th>
                <th className={clsx(th, "hidden sm:table-cell")}>Abrechnung</th>
                <th className={clsx(th, "text-right")}>Wert</th>
                <th className={clsx(th, "hidden text-right sm:table-cell")}>Saldo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tx.map((t) => (
                <tr key={t.id}>
                  <td className={clsx(td, "tnum whitespace-nowrap text-muted")}>{formatDate(parseISO(t.date)).slice(0, 6)}<span className="hidden sm:inline">{t.date.slice(0, 4)}</span></td>
                  <td className={clsx(td, "w-full")}>
                    {t.text}
                    {t.detail && <span className="block text-xs text-muted">{t.detail}</span>}
                  </td>
                  <td className={clsx(td, "tnum hidden whitespace-nowrap text-muted sm:table-cell")}>{t.invoiceNo}</td>
                  <td className={clsx(td, "tnum text-right whitespace-nowrap", t.amount > 0 && "text-ok")}>{formatSignedEUR(t.amount)}</td>
                  <td className={clsx(td, "tnum hidden text-right whitespace-nowrap sm:table-cell")}>{formatEUR(running.get(t.id) ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-border bg-surface-2">
              <tr>
                <th className={clsx(th, "hidden sm:table-cell")}>Nr.</th>
                <th className={th}>Datum</th>
                <th className={th}>Titel</th>
                <th className={clsx(th, "hidden sm:table-cell")}>Status</th>
                <th className={clsx(th, "text-right")}>Betrag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {state.invoices.map((i) => (
                <tr key={i.id} onClick={() => setInv(i)} className="cursor-pointer hover:bg-surface-2">
                  <td className={clsx(td, "tnum hidden whitespace-nowrap text-link sm:table-cell")}>{i.no}</td>
                  <td className={clsx(td, "tnum whitespace-nowrap text-muted")}>{formatDate(parseISO(i.date))}</td>
                  <td className={clsx(td, "w-full")}>
                    {i.title}
                    <span className="block text-xs text-muted sm:hidden">{i.status === "bezahlt" ? "Bezahlt" : "Lastschrift folgt"}</span>
                  </td>
                  <td className={clsx(td, "hidden whitespace-nowrap sm:table-cell", i.status === "bezahlt" ? "text-muted" : "text-warn")}>{i.status === "bezahlt" ? "Bezahlt" : "Lastschrift folgt"}</td>
                  <td className={clsx(td, "tnum text-right whitespace-nowrap font-medium")}>{formatEUR(i.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <InvoiceDetail inv={inv} onClose={() => setInv(null)} />
      <TopUpSheet open={topUp} onClose={() => setTopUp(false)} />
    </div>
  );
}
