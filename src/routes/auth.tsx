import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Sprout } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Login or Register — CropYieldAI" }] }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("login");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const suppressRedirect = useRef(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) nav({ to: "/dashboard", replace: true });
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e: any, s: any) => {
      // If we're in the middle of a signup flow, avoid auto-redirecting.
      if (s?.user && !suppressRedirect.current) nav({ to: "/dashboard", replace: true });
    });
    return () => subscription.unsubscribe();
  }, [nav]);

  async function onLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    const email = loginEmail.trim();
    const password = loginPassword;
    console.log("Login payload:", { email, password });

    if (!email || !password) {
      setMessage({ type: "error", text: "Email and password are required." });
      setLoading(false);
      toast.error("Please fill in all fields");
      return;
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) {
        setMessage({ type: "error", text: error.message });
        toast.error(error.message);
      } else {
        setMessage({ type: "success", text: "✓ Login successful! Redirecting..." });
        toast.success("Welcome back!");
      }
    } catch (err) {
      setLoading(false);
      const msg = (err as Error).message || "Login failed";
      setMessage({ type: "error", text: msg });
      toast.error(msg);
    }
  }

  async function onRegister(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);
    const name = registerName.trim();
    const email = registerEmail.trim();
    const password = registerPassword;
    console.log("Register payload:", { name, email, password });

    if (!name || !email || !password) {
      setMessage({ type: "error", text: "All fields are required." });
      setLoading(false);
      toast.error("Please fill in all fields");
      return;
    }

    if (password.length < 6) {
      setMessage({ type: "error", text: "Password must be at least 6 characters." });
      setLoading(false);
      toast.error("Password too short");
      return;
    }

    try {
      // Temporarily suppress auth-state redirect while signup completes.
      suppressRedirect.current = true;

      const { error, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
          emailRedirectTo: window.location.origin,
        },
      });

      // Ensure no lingering session exists client-side after signup.
      // Some Supabase configurations may create a session on signUp; explicitly sign out here.
      try {
        await supabase.auth.signOut();
      } catch (signOutErr) {
        // Non-fatal; continue to show success message.
        // eslint-disable-next-line no-console
        console.warn("signOut after signUp failed", signOutErr);
      }

      setLoading(false);
      suppressRedirect.current = false;

      if (error) {
        setMessage({ type: "error", text: error.message });
        toast.error(error.message);
      } else {
        const successText = "Account created successfully. Please login to continue.";
        setMessage({ type: "success", text: successText });
        toast.success(successText);

        // Switch user to the Login tab and clear the registration form.
        setTab("login");
        setRegisterName("");
        setRegisterEmail("");
        setRegisterPassword("");

        // Do NOT create a session, do NOT redirect to dashboard. User must log in manually.
      }
    } catch (err) {
      setLoading(false);
      suppressRedirect.current = false;
      const msg = (err as Error).message || "Registration failed";
      setMessage({ type: "error", text: msg });
      toast.error(msg);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 font-bold text-2xl mb-6">
          <div className="rounded-xl bg-primary/15 p-2"><Sprout className="size-6 text-primary" /></div>
          <span className="text-gradient">CropYieldAI</span>
        </Link>
        <div className="glass rounded-3xl p-8">
          {message && (
            <div className={`rounded-xl p-4 mb-6 font-medium text-sm ${
              message.type === "success" 
                ? "bg-emerald-50 border border-emerald-200 text-emerald-700" 
                : "bg-red-50 border border-red-200 text-red-700"
            }`}>
              {message.text}
            </div>
          )}
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <form onSubmit={onLogin} className="space-y-4">
                <div><Label htmlFor="le">Email</Label><Input id="le" name="email" type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} /></div>
                <div><Label htmlFor="lp">Password</Label><Input id="lp" name="password" type="password" required minLength={6} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} /></div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "Signing in…" : "Sign In"}</Button>
              </form>
            </TabsContent>
            <TabsContent value="register">
              <form onSubmit={onRegister} className="space-y-4">
                <div><Label htmlFor="rn">Full Name</Label><Input id="rn" name="name" required value={registerName} onChange={(e) => setRegisterName(e.target.value)} /></div>
                <div><Label htmlFor="re">Email</Label><Input id="re" name="email" type="email" required value={registerEmail} onChange={(e) => setRegisterEmail(e.target.value)} /></div>
                <div><Label htmlFor="rp">Password</Label><Input id="rp" name="password" type="password" required minLength={6} value={registerPassword} onChange={(e) => setRegisterPassword(e.target.value)} /></div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? "Creating…" : "Create Account"}</Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </motion.div>
    </div>
  );
}
