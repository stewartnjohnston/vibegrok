import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney, type CategoryTotal } from "@/lib/statement";

export function SpendChart({ data }: { data: CategoryTotal[] }) {
  const [ready, setReady] = useState(false);
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    setReady(true);
  }, []);

  if (data.length === 0) {
    return <p className="flex h-56 items-center text-sm text-muted">No purchases in this view.</p>;
  }

  if (!ready) {
    return <div className="h-56" aria-hidden="true" />;
  }

  return (
    <div className="h-56 w-full md:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="name"
            width={112}
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--color-muted)", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "var(--color-wash)" }}
            formatter={(value) => formatMoney(Number(value ?? 0))}
            contentStyle={{
              background: "var(--color-elevated)",
              border: "1px solid var(--color-line)",
              borderRadius: 8,
              color: "var(--color-fg)",
              fontSize: 13,
            }}
          />
          <Bar
            dataKey="total"
            fill="var(--color-ink)"
            radius={[0, 4, 4, 0]}
            barSize={10}
            isAnimationActive={!reduceMotion}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduce(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return reduce;
}
