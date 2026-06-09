import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Download, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — CropYieldAI" }] }),
  component: HistoryPage,
});

function HistoryPage() {
  const { data } = useQuery({
    queryKey: ["predictions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("predictions").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");

  const rows = useMemo(() => {
    const all = (data ?? []) as any[];
    return all.filter(p =>
      (cat === "all" || p.yield_category === cat) &&
      (q === "" || p.crop.toLowerCase().includes(q.toLowerCase()))
    );
  }, [data, q, cat]);

  function exportCsv() {
    const header = ["Date","Crop","Area","Temp","Rain","Humidity","N","P","K","pH","Yield(t/ha)","Mann/acre","Category"];
    const lines = [header.join(",")];
    rows.forEach((p: any) => lines.push([
      new Date(p.created_at).toISOString(), p.crop, p.area, p.temperature, p.rainfall, p.humidity,
      p.nitrogen, p.phosphorus, p.potassium, p.ph, p.yield_ton_per_hectare, p.mann_per_acre, p.yield_category,
    ].join(",")));
    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "predictions.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold mb-6">Prediction History</motion.h1>

      <div className="glass rounded-2xl p-4 mb-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by crop…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <Select value={cat} onValueChange={setCat}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {["Low","Moderate","High","Excellent"].map((c: string) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button onClick={exportCsv} variant="outline" className="gap-2"><Download className="size-4" /> Export CSV</Button>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-primary/5 text-left">
              <tr>{["Date","Crop","Area","Temp","Rain","Hum","N","P","K","pH","Yield","Cat"].map(h =>
                <th key={h} className="px-3 py-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={12} className="p-8 text-center text-muted-foreground">No predictions yet.</td></tr>}
              {rows.map((p: any) => (
                <tr key={p.id} className="border-t hover:bg-accent/20">
                  <td className="px-3 py-2.5 whitespace-nowrap">{new Date(p.created_at).toLocaleDateString()}</td>
                  <td className="px-3 py-2.5 font-medium">{p.crop}</td>
                  <td className="px-3 py-2.5">{p.area}</td>
                  <td className="px-3 py-2.5">{p.temperature}°</td>
                  <td className="px-3 py-2.5">{p.rainfall}mm</td>
                  <td className="px-3 py-2.5">{p.humidity}%</td>
                  <td className="px-3 py-2.5">{p.nitrogen}</td>
                  <td className="px-3 py-2.5">{p.phosphorus}</td>
                  <td className="px-3 py-2.5">{p.potassium}</td>
                  <td className="px-3 py-2.5">{p.ph}</td>
                  <td className="px-3 py-2.5 font-semibold">{p.yield_ton_per_hectare} t/ha</td>
                  <td className="px-3 py-2.5"><Badge cat={p.yield_category} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Badge({ cat }: { cat: string }) {
  const colors: Record<string, string> = {
    Low: "bg-red-100 text-red-700",
    Moderate: "bg-yellow-100 text-yellow-800",
    High: "bg-blue-100 text-blue-700",
    Excellent: "bg-green-100 text-green-700",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colors[cat] ?? ""}`}>{cat}</span>;
}
