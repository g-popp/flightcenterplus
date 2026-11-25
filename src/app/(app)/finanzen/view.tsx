"use client";

import { useState } from "react";
import clsx from "clsx";
import { ArrowDownLeft, ArrowUpRight, Download, FileText, Plus } from "lucide-react";
import { useDemoState } from "@/lib/store";
import { Badge, Button, Card, Chip, Field, Input, PageHeader, Segmented } from "@/components/ui/primitives";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { balance } from "@/lib/selectors";
import { formatDate, formatDateShort, formatEUR, formatSignedEUR, parseISO } from "@/lib/format";
import type { Invoice, Transaction } from "@/lib/types";

function InvoiceDetail({ inv, onClose }: { inv: Invoice | null; onClose: () => void }) {
  const toast = useToast();
  if (!inv) return null;
  return (
    <Sheet open onClose={onClose} title={`${inv.title} ${inv.no}`} description={`vom ${formatDate(parseISO(inv.date))}`}>
      <ul className="divide-y divide-border rounded-2xl border border-border text-sm">
        {inv.lines.map((l, i) => (
          <li key={i} className="flex justify-between gap-4 px-4 py-2.5">
            <span className="text-muted">{l.text}</span>
            <span className="tnum shrink-0">{formatEUR(l.amount)}</span>
          </li>
        ))}
        <li className="flex justify-between px-4 py-3 font-semibold">
          <span>Gesamt</span>
          <span className="tnum">{formatEUR(inv.amount)}</span>
        </li>
      </ul>
      <p className="mt-3 text-sm text-muted">
        {inv.status === "bezahlt" ? "Per SEPA-Lastschrift beglichen." : "Wird in den nächsten Tagen per SEPA-Lastschrift eingezogen."}
      </p>
      <Button variant="secondary" className="mt-4 w-full" onClick={() => toast("PDF-Download in der Demo nicht verfügbar", "error")}>
        <Download className="size-4" /> Als PDF herunterladen
      </Button>
    </Sheet>
  );
}

function TopUpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { topUp } = useDemoState();
  const toast = useToast();
  const [amount, setAmount] = useState("500");
  return (
    <Sheet open={open} onClose={onClose} title="Akontozahlung" description="Vorauszahlung z. B. für den Prüfungsflug">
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
        <p className="rounded-xl bg-surface-2/70 px-3 py-2 text-sm text-muted">Der Betrag wird per SEPA-Lastschrift von deinem hinterlegten Konto eingezogen.</p>
        <Button
          size="lg"
          className="w-full"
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
        subtitle="Konten, Abrechnungen und Lastschriften"
        actions={
          <Button variant="secondary" onClick={() => setTopUp(true)}>
            <Plus className="size-4" /> Akontozahlung
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Card className="bg-gradient-to-br from-[#163a68] to-[#1f4f8b] p-5 text-white dark:from-[#16304f] dark:to-[#1d3f68]">
          <p className="text-sm text-white/70">Personenkonto</p>
          <p className="tnum mt-1 text-3xl font-semibold tracking-tight">{formatEUR(bal)}</p>
          <p className="mt-2 text-sm text-white/70">{open.length ? `${formatEUR(open.reduce((s, i) => s + i.amount, 0))} werden per Lastschrift eingezogen` : "Alles beglichen"}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted">Akontozahlung</p>
          <p className="tnum mt-1 text-3xl font-semibold tracking-tight">{formatEUR(akonto)}</p>
          <p className="mt-2 text-sm text-muted">Guthaben für spätere Abrechnungen</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted">Abgerechnet {year}</p>
          <p className="tnum mt-1 text-3xl font-semibold tracking-tight">{formatEUR(spent)}</p>
          <p className="mt-2 text-sm text-muted">{state.invoices.length} Rechnungen</p>
        </Card>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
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
          <div className="flex gap-2">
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
          <ul className="divide-y divide-border">
            {tx.map((t) => (
              <li key={t.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className={clsx("flex size-9 shrink-0 items-center justify-center rounded-full", t.amount < 0 ? "bg-surface-2 text-muted" : "bg-ok-soft text-ok")}>
                  {t.amount < 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownLeft className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{t.text}</p>
                  <p className="truncate text-sm text-muted">
                    {formatDateShort(parseISO(t.date))}
                    {t.invoiceNo ? ` · RE ${t.invoiceNo}` : ""}
                    {t.detail ? ` · ${t.detail}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className={clsx("tnum font-semibold", t.amount > 0 && "text-ok")}>{formatSignedEUR(t.amount)}</p>
                  <p className="tnum text-xs text-muted">Saldo {formatEUR(running.get(t.id) ?? 0)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {state.invoices.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => setInv(i)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2/60 sm:px-5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted">
                    <FileText className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{i.title}</p>
                    <p className="text-sm text-muted">
                      Nr. {i.no} · {formatDate(parseISO(i.date))}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tnum font-semibold">{formatEUR(i.amount)}</p>
                    <Badge tone={i.status === "bezahlt" ? "ok" : "warn"}>{i.status === "bezahlt" ? "Bezahlt" : "Lastschrift folgt"}</Badge>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <InvoiceDetail inv={inv} onClose={() => setInv(null)} />
      <TopUpSheet open={topUp} onClose={() => setTopUp(false)} />
    </div>
  );
}
