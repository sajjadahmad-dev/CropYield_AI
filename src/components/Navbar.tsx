import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Sprout, Menu, X, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/predict", label: "Predict" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/history", label: "History" },
  { to: "/assistant", label: "AI Assistant" },
  { to: "/about", label: "About" },
  { to: "/account", label: "My Account" },
];

export function Navbar({ authed }: { authed: boolean }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.invalidate();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <header className="sticky top-0 z-40 glass">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <div className="rounded-xl bg-primary/15 p-2"><Sprout className="size-5 text-primary" /></div>
          <span className="text-gradient">CropYieldAI</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {(authed ? LINKS : LINKS.filter(l => l.to === "/" || l.to === "/about")).map(l => (
            <Link
              key={l.to}
              to={l.to}
              className="px-3 py-2 rounded-lg text-sm font-medium text-foreground/70 hover:text-foreground hover:bg-accent/40 transition"
              activeProps={{ className: "px-3 py-2 rounded-lg text-sm font-medium text-primary bg-primary/10" }}
            >{l.label}</Link>
          ))}
          {authed ? (
            <Button variant="ghost" size="sm" onClick={handleLogout} className="ml-2 gap-2">
              <LogOut className="size-4" /> Logout
            </Button>
          ) : (
            <Button asChild size="sm" className="ml-2"><Link to="/auth">Login</Link></Button>
          )}
        </nav>

        <button className="lg:hidden p-2" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="lg:hidden overflow-hidden border-t">
            <div className="flex flex-col p-3 gap-1">
              {(authed ? LINKS : LINKS.filter(l => l.to === "/" || l.to === "/about")).map(l => (
                <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="px-3 py-2 rounded-lg text-sm font-medium hover:bg-accent/40">
                  {l.label}
                </Link>
              ))}
              {authed ? (
                <Button variant="ghost" onClick={handleLogout} className="justify-start gap-2"><LogOut className="size-4" /> Logout</Button>
              ) : (
                <Button asChild><Link to="/auth">Login</Link></Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
