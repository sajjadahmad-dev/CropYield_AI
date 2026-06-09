import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { User, Mail, Calendar, Activity, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "My Account — CropYieldAI" }] }),
  component: Account,
});

function Account() {
  const { data } = useQuery({
    queryKey: ["account"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", u.user!.id).maybeSingle();
      const { data: preds } = await supabase.from("predictions").select("crop,created_at,yield_category").order("created_at", { ascending: false }).limit(5);
      const { count } = await supabase.from("predictions").select("*", { count: "exact", head: true });
      return { user: u.user, profile, recent: preds ?? [], count: count ?? 0 };
    },
  });

  if (!data) return <div className="p-10 text-center text-muted-foreground">Loading…</div>;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold">My Account</motion.h1>

      <div className="glass rounded-2xl p-6 flex items-center gap-5">
        <div className="size-16 rounded-2xl bg-primary/15 flex items-center justify-center">
          <User className="size-8 text-primary" />
        </div>
        <div>
          <div className="text-xl font-semibold">{data.profile?.name ?? "Farmer"}</div>
          <div className="text-sm text-muted-foreground flex items-center gap-1"><Mail className="size-3.5" /> {data.user?.email}</div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Stat icon={Activity} label="Total Predictions" value={String(data.count)} />
        <Stat icon={Calendar} label="Joined" value={new Date(data.user!.created_at).toLocaleDateString()} />
        <Stat icon={CheckCircle2} label="Status" value="Active" />
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="font-semibold mb-3">Recent Activity</h3>
        {data.recent.length === 0 ? <p className="text-muted-foreground text-sm">No recent predictions.</p> : (
          <ul className="divide-y">
            {data.recent.map((p: any, i: number) => (
              <li key={i} className="py-2.5 flex items-center justify-between">
                <span className="font-medium">{p.crop}</span>
                <span className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</span>
                <span className="text-xs font-semibold text-primary">{p.yield_category}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
function Stat({ icon: Icon, label, value }: any) {
  return <div className="glass rounded-2xl p-5"><Icon className="size-5 text-primary mb-2" /><div className="text-xl font-bold">{value}</div><div className="text-xs text-muted-foreground">{label}</div></div>;
}
