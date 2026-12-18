import { useEffect, useMemo, useRef, useState } from "react";
import {
  Car,
  Circle,
  Clapperboard,
  HeartPulse,
  Landmark,
  Plane,
  Repeat,
  Search,
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  Zap,
} from "lucide-react";
import { ACCOUNT, SAMPLE_TRANSACTIONS } from "@/data/sample";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SpendChart } from "@/components/spend-chart";
import { VisaCard } from "@/components/visa-card";
import { cn } from "@/lib/utils";
import {
  authCode,
  availableCredit,
  categoryTotals,
  creditsCents,
  formatDate,
  formatDateLong,
  formatMoney,
  formatMonth,
  inRange,
  loadLedger,
  netCents,
  parseTransactionsCsv,
  pendingCents,
  purchasesCents,
  rangeFor,
  saveLedger,
  toCsv,
  type PeriodKey,
  type Transaction,
} from "@/lib/statement";

const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "cycle", label: "This cycle" },
  { key: "previous", label: "Last cycle" },
  { key: "year", label: "2026" },
];

const ICONS: Record<string, typeof Circle> = {
  Groceries: ShoppingBasket,
  Dining: Utensils,
  Travel: Plane,
  Transit: Car,
  Shopping: ShoppingBag,
  Subscriptions: Repeat,
  Health: HeartPulse,
  Utilities: Zap,
  Entertainment: Clapperboard,
  Payments: Landmark,
};

export function LedgerApp() {
  const [imported, setImported] = useState<Transaction[] | null>(null);
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [hydrated, setHydrated] = useState(false);
  const [period, setPeriod] = useState<PeriodKey>("cycle");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [flipSigns, setFlipSigns] = useState(false);
  const [importError, setImportError] = useState("");
  const [importNote, setImportNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const stored = loadLedger();
    setImported(stored.imported);
    setMemos(stored.memos);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveLedger({ imported, memos });
  }, [hydrated, imported, memos]);

  const book = imported ?? SAMPLE_TRANSACTIONS;
  const range = useMemo(() => rangeFor(period, book), [period, book]);

  const periodTx = useMemo(() => book.filter((tx) => inRange(tx, range)), [book, range]);

  const categories = useMemo(() => categoryTotals(periodTx).map((row) => row.name), [periodTx]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return periodTx
      .filter((tx) => (category === "all" ? true : tx.category === category))
      .filter((tx) => {
        if (!q) return true;
        return (
          tx.merchant.toLowerCase().includes(q) ||
          tx.city.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [periodTx, category, query]);

  const chartData = useMemo(
    () => categoryTotals(visible.filter((tx) => tx.category !== "Payments")),
    [visible],
  );

  const selected = book.find((tx) => tx.id === selectedId) ?? null;
  const groups = groupByMonth(visible);

  function exportCsv() {
    const csv = toCsv(visible, memos);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "visa-statement.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function onFile(file: File) {
    setImportError("");
    setImportNote("");
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const result = parseTransactionsCsv(String(reader.result ?? ""), flipSigns);
        if (!result.transactions.length) {
          setImportError("No transactions found. Check the column names and try again.");
          return;
        }
        setImported(result.transactions);
        setCategory("all");
        setPeriod("cycle");
        setImportNote(
          `Imported ${result.transactions.length} transactions${
            result.skipped ? `. Skipped ${result.skipped} rows.` : "."
          }`,
        );
        setImportOpen(false);
      } catch (error) {
        setImportError(error instanceof Error ? error.message : "Could not read that file.");
      }
    };
    reader.readAsText(file);
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted">{imported ? "Imported file" : "Sample statement"}</p>
          <h1 className="text-3xl font-medium tracking-tight text-fg">Visa statement</h1>
          <p className="mt-1 text-sm text-muted">
            {ACCOUNT.product} ···· {ACCOUNT.last4}
            <span className="mx-2 text-line">/</span>
            {formatDateLong(range.from)} – {formatDateLong(range.to)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {imported ? (
            <Button
              variant="ghost"
              onClick={() => {
                setImported(null);
                setImportNote("");
                setCategory("all");
              }}
            >
              Restore sample
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            Import
          </Button>
          <Button variant="outline" onClick={exportCsv} disabled={visible.length === 0}>
            Export
          </Button>
        </div>
      </header>

      <section className="grid items-center gap-6 lg:grid-cols-2">
        <VisaCard
          holder={ACCOUNT.holder}
          product={ACCOUNT.product}
          last4={ACCOUNT.last4}
          exp={ACCOUNT.exp}
        />
        <dl className="grid grid-cols-2 gap-3">
          <Stat label="Purchases" value={formatMoney(purchasesCents(visible))} />
          <Stat label="Pending" value={formatMoney(pendingCents(visible))} />
          <Stat label="Credits" value={formatMoney(creditsCents(visible))} />
          <Stat
            label="Available credit"
            value={formatMoney(availableCredit(book, ACCOUNT.limitCents))}
            hint={`of ${formatMoney(ACCOUNT.limitCents)}`}
          />
        </dl>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5 shadow-panel">
        <h2 className="text-lg font-medium text-fg">Purchases by category</h2>
        <p className="mt-1 text-sm text-muted">Posted and pending charges in this view. Payments are left out.</p>
        <div className="mt-4">
          <SpendChart data={chartData} />
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5 shadow-panel">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="radiogroup" aria-label="Statement period" className="flex rounded-md bg-wash p-1">
              {PERIODS.map((item) => {
                const active = period === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={cn(
                      "press min-h-11 flex-1 rounded-sm px-3 text-sm font-medium sm:flex-none",
                      active ? "bg-ink text-ink-fg" : "text-muted hover:text-fg",
                    )}
                    onClick={() => {
                      setPeriod(item.key);
                      setCategory("all");
                    }}
                  >
                    {item.key === "year" ? rangeFor("year", book).label : item.label}
                  </button>
                );
              })}
            </div>
            <div className="relative min-w-0 sm:w-72">
              <label htmlFor="search" className="sr-only">
                Search transactions
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
              <input
                id="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search merchant or city"
                className="h-11 w-full rounded-sm border border-line bg-elevated pr-3 pl-9 text-sm text-fg outline-none placeholder:text-subtle focus-visible:ring-2 focus-visible:ring-ink/30"
              />
            </div>
          </div>

          <div className="flex max-w-full gap-2 overflow-x-auto" role="toolbar" aria-label="Categories">
            <Chip active={category === "all"} onClick={() => setCategory("all")}>
              All
            </Chip>
            {categories.map((name) => (
              <Chip key={name} active={category === name} onClick={() => setCategory(name)}>
                {name}
              </Chip>
            ))}
          </div>

          <p className="text-sm text-muted">
            {visible.length} {visible.length === 1 ? "transaction" : "transactions"}
            <span className="mx-2 text-line">/</span>
            Net {formatMoney(netCents(visible))}
          </p>
        </div>

        {visible.length === 0 ? (
          <p className="mt-6 text-sm text-muted">Nothing matches this view.</p>
        ) : (
          <div className="mt-2" data-testid="tx-list">
            {groups.map((group) => (
              <div key={group.key}>
                <h3 className="px-2 pt-5 text-sm font-medium text-muted">{group.label}</h3>
                <ul>
                  {group.items.map((tx) => {
                    const Icon = ICONS[tx.category] ?? Circle;
                    const credit = tx.amountCents < 0;
                    return (
                      <li key={tx.id} className="border-b border-line last:border-0">
                        <button
                          type="button"
                          className="press flex min-h-11 w-full items-center gap-3 rounded-md px-2 py-3 text-left hover:bg-wash focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/30"
                          onClick={() => setSelectedId(tx.id)}
                        >
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-wash text-ink">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-fg">{tx.merchant}</span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
                              <span>{tx.category}</span>
                              <span>{tx.city}</span>
                              <span>{formatDate(tx.date)}</span>
                              {tx.status === "pending" ? <Badge>Pending</Badge> : null}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "shrink-0 text-sm font-medium tabular-nums",
                              credit ? "text-credit" : "text-fg",
                            )}
                          >
                            {formatMoney(tx.amountCents)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-sm text-pretty text-muted">
        Figures come from the loaded statement. Visa network data is not connected. Notes stay on this device.
      </p>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        title={selected?.merchant ?? "Transaction"}
        description={selected ? `${selected.category} · ${formatDateLong(selected.date)}` : undefined}
      >
        {selected ? (
          <div className="flex flex-col gap-4">
            <p className={cn("text-2xl font-medium tabular-nums", selected.amountCents < 0 && "text-credit")}>
              {formatMoney(selected.amountCents)}
            </p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <Detail label="Status" value={selected.status === "pending" ? "Pending" : "Posted"} />
              <Detail label="Category" value={selected.category} />
              <Detail label="Location" value={selected.city} />
              <Detail label="Card" value={`···· ${ACCOUNT.last4}`} />
              <Detail label="Auth code" value={authCode(selected)} />
              <Detail label="Date" value={formatDateLong(selected.date)} />
            </dl>
            <label className="flex flex-col gap-2 text-sm font-medium text-fg" htmlFor="memo">
              Note
              <textarea
                id="memo"
                value={memos[selected.id] ?? ""}
                maxLength={500}
                rows={3}
                placeholder="Saved on this device"
                onChange={(event) =>
                  setMemos((current) => ({ ...current, [selected.id]: event.target.value }))
                }
                className="rounded-sm border border-line bg-elevated px-3 py-2 text-sm font-normal text-fg outline-none placeholder:text-subtle focus-visible:ring-2 focus-visible:ring-ink/30"
              />
            </label>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Import a CSV"
        description="Use columns named date, merchant, and amount. Positive amounts are purchases. Negative amounts and parentheses are credits. Debit and credit columns work too."
      >
        <div className="flex flex-col gap-4">
          <label className="flex items-start gap-3 text-sm text-fg">
            <input
              type="checkbox"
              checked={flipSigns}
              onChange={(event) => setFlipSigns(event.target.checked)}
              className="mt-1 size-4"
            />
            <span>My file shows purchases as negative amounts</span>
          </label>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onFile(file);
              event.target.value = "";
            }}
          />
          <Button onClick={() => fileRef.current?.click()}>Choose CSV</Button>
          {importError ? <p className="text-sm text-fg">{importError}</p> : null}
          {importNote ? <p className="text-sm text-muted">{importNote}</p> : null}
        </div>
      </Dialog>
    </main>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-elevated p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-2 text-xl font-medium tabular-nums tracking-tight text-fg">{value}</dd>
      {hint ? <p className="mt-1 text-xs text-subtle">{hint}</p> : null}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "press min-h-11 shrink-0 rounded-sm px-3 text-sm font-medium",
        active ? "bg-ink text-ink-fg" : "bg-wash text-muted hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="mt-1 font-medium text-fg">{value}</dd>
    </div>
  );
}

function groupByMonth(txs: Transaction[]) {
  const groups: { key: string; label: string; items: Transaction[] }[] = [];
  for (const tx of txs) {
    const key = tx.date.slice(0, 7);
    let group = groups.find((item) => item.key === key);
    if (!group) {
      group = { key, label: formatMonth(key), items: [] };
      groups.push(group);
    }
    group.items.push(tx);
  }
  return groups;
}
