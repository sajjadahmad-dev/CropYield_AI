import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Sprout, TrendingUp, Wheat, Calendar } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid } from "recharts";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — CropYieldAI" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data } = useQuery({
    queryKey: ["predictions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("predictions").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const preds = (data ?? []) as any[];
  const total = preds.length;
  const avgYield = total ? +(preds.reduce((s, p) => s + Number(p.yield_ton_per_hectare), 0) / total).toFixed(2) : 0;
  const avgMann = total ? +(preds.reduce((s, p) => s + Number(p.mann_per_acre), 0) / total).toFixed(2) : 0;
  const latest = preds[0];

  const trend = [...preds].slice(0, 12).reverse().map((p, i) => ({
    name: new Date(p.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    yield: Number(p.yield_ton_per_hectare),
  }));

  const dist = ["Low", "Moderate", "High", "Excellent"].map((c) => ({
    category: c,
    count: preds.filter((p) => p.yield_category === c).length,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold mb-6">
        Dashboard
      </motion.h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon={Sprout} label="Total Predictions" value={String(total)} />
        <Stat icon={TrendingUp} label="Avg Yield (t/ha)" value={String(avgYield)} />
        <Stat icon={Wheat} label="Avg Mann/Acre" value={String(avgMann)} />
        <Stat icon={Calendar} label="Latest Crop" value={latest?.crop ?? "—"} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Yield Trend (t/ha)">
          {trend.length ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.02 140)" />
                <XAxis dataKey="name" stroke="oklch(0.5 0.03 150)" fontSize={12} />
                <YAxis stroke="oklch(0.5 0.03 150)" fontSize={12} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.9 0.02 140)" }} />
                <Line type="monotone" dataKey="yield" stroke="oklch(0.55 0.18 145)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </Card>
        <Card title="Prediction Categories">
          {total ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={dist}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.02 140)" />
                <XAxis dataKey="category" stroke="oklch(0.5 0.03 150)" fontSize={12} />
                <YAxis stroke="oklch(0.5 0.03 150)" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid oklch(0.9 0.02 140)" }} />
                <Bar dataKey="count" fill="oklch(0.55 0.18 145)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty />}
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <motion.div whileHover={{ y: -3 }} className="glass rounded-2xl p-5">
      <Icon className="size-6 text-primary mb-3" />
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </motion.div>
  );
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="glass rounded-2xl p-6"><h3 className="font-semibold mb-4">{title}</h3>{children}</div>;
}
function Empty() {
  return <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">No predictions yet — make one!</div>;
}
