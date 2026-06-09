import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Sprout, CloudSun, Brain, LineChart, ArrowRight, Leaf, Wheat,
  Bot, MessageSquare, Bug, FlaskConical, TrendingUp, CloudRain,
  CheckCircle2, User, ClipboardList, Database, Server, Code2, Cpu,
  ExternalLink, ChevronRight, BarChart3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/hooks/useAuth";
import heroField from "@/assets/hero-field.jpg";
import cropWheat from "@/assets/crop-wheat.jpg";
import cropRice from "@/assets/crop-rice.jpg";
import cropMaize from "@/assets/crop-maize.jpg";
import cropCotton from "@/assets/crop-cotton.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CropYieldAI — AI-Based Crop Yield Prediction" },
      { name: "description", content: "Predict crop yield using machine learning, weather conditions, and soil nutrients." },
      { property: "og:title", content: "CropYieldAI — AI-Based Crop Yield Prediction" },
      { property: "og:description", content: "Predict crop yield using machine learning, weather conditions, and soil nutrients." },
      { property: "og:image", content: heroField },
    ],
  }),
  component: Landing,
});

const STATS = [
  { value: "50+", label: "Crops Supported", icon: Sprout },
  { value: "AI", label: "Powered Prediction", icon: Brain },
  { value: "Live", label: "Weather Integration", icon: CloudSun },
  { value: "100%", label: "Farmer Friendly", icon: Leaf },
];

const CROPS = [
  { name: "Wheat", img: cropWheat, note: "Rabi staple" },
  { name: "Rice", img: cropRice, note: "Kharif paddy" },
  { name: "Maize", img: cropMaize, note: "High-yield grain" },
  { name: "Cotton", img: cropCotton, note: "Cash crop" },
];

const FLOATERS = [
  { Icon: Leaf, left: "6%", top: "18%", delay: 0, size: 28 },
  { Icon: Sprout, left: "88%", top: "22%", delay: 0.6, size: 32 },
  { Icon: Wheat, left: "12%", top: "70%", delay: 1.2, size: 30 },
  { Icon: Leaf, left: "82%", top: "65%", delay: 0.3, size: 24 },
  { Icon: Sprout, left: "45%", top: "12%", delay: 0.9, size: 22 },
  { Icon: Wheat, left: "70%", top: "82%", delay: 1.5, size: 26 },
];

const AI_FEATURES = [
  { icon: FlaskConical, text: "Fertilizers" },
  { icon: Leaf, text: "Soil Health" },
  { icon: Bug, text: "Crop Diseases" },
  { icon: TrendingUp, text: "Yield Improvement" },
  { icon: CloudRain, text: "Weather Impact" },
];

const HOW_IT_WORKS = [
  { step: 1, icon: ClipboardList, title: "Enter Crop Details", desc: "Select crop type, soil nutrients, and area size." },
  { step: 2, icon: CloudSun, title: "Fetch Live Weather", desc: "Auto-detect location and get real-time weather data." },
  { step: 3, icon: Brain, title: "AI Predicts Yield", desc: "Machine learning model calculates expected yield." },
  { step: 4, icon: BarChart3, title: "View Dashboard", desc: "Interactive charts show trends and predictions." },
  { step: 5, icon: MessageSquare, title: "Get Farming Insights", desc: "AI Assistant provides personalized recommendations." },
];

const TECH_STACK = [
  { icon: Brain, label: "Machine Learning" },
  { icon: Database, label: "Random Forest" },
  { icon: CloudSun, label: "OpenWeather API" },
  { icon: Bot, label: "Groq AI" },
  { icon: Code2, label: "React + TypeScript" },
  { icon: Server, label: "Python Backend" },
];

function Landing() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen">
      <Navbar authed={!!user} />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img
            src={heroField}
            alt="Lush green crop field at sunset"
            className="size-full object-cover"
            width={1600}
            height={900}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/60 to-background" />
        </div>

        {FLOATERS.map(({ Icon, left, top, delay, size }, i) => (
          <motion.div
            key={i}
            className="absolute text-primary/40 pointer-events-none"
            style={{ left, top }}
            initial={{ opacity: 0, y: 0, rotate: -10 }}
            animate={{
              opacity: [0, 1, 1, 0.8],
              y: [0, -18, 0, -12, 0],
              rotate: [-10, 8, -6, 10, -10],
            }}
            transition={{ duration: 8, delay, repeat: Infinity, ease: "easeInOut" }}
          >
            <Icon style={{ width: size, height: size }} />
          </motion.div>
        ))}

        <div className="relative mx-auto max-w-7xl px-4 py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-10 items-center">
            {/* Left: Text */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <motion.div
                className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-sm font-medium text-primary mb-6"
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                <Sprout className="size-4" /> Final Year Project · UAF Toba Tek Singh
              </motion.div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight drop-shadow-sm">
                <span className="text-gradient">AI-Based Crop Yield</span>
                <br /> Prediction
              </h1>
              <p className="mt-5 max-w-lg text-base text-foreground/80">
                Predict crop yield using machine learning, weather conditions, and soil nutrients —
                built for farmers, agronomists, and researchers.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild size="lg" className="gap-2 shadow-[var(--shadow-glow)]">
                  <Link to={user ? "/predict" : "/auth"}>Get Started <ArrowRight className="size-4" /></Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/auth">Login</Link>
                </Button>
              </div>
            </motion.div>

            {/* Right: Prediction Preview Card */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="relative"
            >
              <div className="glass rounded-3xl p-6 border border-primary/20 shadow-[var(--shadow-glow)]">
                <div className="flex items-center gap-2 mb-4">
                  <div className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-xs font-medium text-emerald-400 uppercase tracking-wider">Live Sample Prediction</span>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Crop</span>
                    <span className="font-semibold flex items-center gap-2">
                      <Wheat className="size-4 text-primary" /> Wheat
                    </span>
                  </div>
                  <div className="h-px bg-border" />
                  <div>
                    <span className="text-sm text-muted-foreground">Yield</span>
                    <div className="mt-1 space-y-1">
                      <div className="text-2xl font-bold text-gradient">4.8 tons/hectare</div>
                      <div className="text-sm text-muted-foreground">≈ 1940 kg/acre</div>
                      <div className="text-sm text-muted-foreground">≈ 48 mann/acre</div>
                    </div>
                  </div>
                  <div className="h-px bg-border" />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Category</span>
                    <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
                      High
                    </span>
                  </div>
                  <div className="pt-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Brain className="size-3.5" />
                      <span>Powered by Random Forest ML model</span>
                    </div>
                  </div>
                </div>
              </div>
              {/* Decorative glow */}
              <div className="absolute -inset-1 bg-primary/10 rounded-3xl blur-xl -z-10" />
            </motion.div>
          </div>

          {/* Stats below hero */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {STATS.map((s) => (
              <motion.div
                key={s.label} whileHover={{ y: -6, scale: 1.02 }}
                className="glass rounded-2xl p-6 text-left"
              >
                <s.icon className="size-7 text-primary mb-3" />
                <div className="text-3xl font-bold">{s.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{s.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl font-bold">
            How It <span className="text-gradient">Works</span>
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
            From soil to screen — get AI-powered crop yield predictions in five simple steps.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {HOW_IT_WORKS.map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.5 }}
              className="relative"
            >
              <div className="glass rounded-2xl p-6 text-center h-full">
                <div className="mx-auto mb-4 inline-flex items-center justify-center size-12 rounded-xl bg-primary/15">
                  <item.icon className="size-6 text-primary" />
                </div>
                <div className="inline-flex items-center justify-center size-6 rounded-full bg-primary text-primary-foreground text-xs font-bold mb-3">
                  {item.step}
                </div>
                <h3 className="font-semibold text-base mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
              {i < HOW_IT_WORKS.length - 1 && (
                <div className="hidden lg:block absolute top-1/2 -right-3 transform -translate-y-1/2 z-10">
                  <ChevronRight className="size-5 text-primary/40" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </section>

      {/* AI ASSISTANT CARD */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="relative overflow-hidden rounded-3xl glass border border-primary/20 p-8 lg:p-12"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="relative grid lg:grid-cols-2 gap-10 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary mb-4">
                <Bot className="size-3.5" /> AI Powered
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold mb-3">
                <span className="text-gradient">AI Farming Assistant</span>
              </h2>
              <p className="text-muted-foreground mb-6 max-w-md">
                Got questions about your crops? Our AI assistant is trained on agricultural best practices and can help you make smarter decisions.
              </p>
              <div className="grid grid-cols-2 gap-3 mb-6">
                {AI_FEATURES.map((f) => (
                  <div key={f.text} className="flex items-center gap-2 text-sm">
                    <div className="inline-flex rounded-lg bg-primary/10 p-1.5">
                      <f.icon className="size-3.5 text-primary" />
                    </div>
                    <span className="text-foreground/80">{f.text}</span>
                  </div>
                ))}
              </div>
              <Button asChild size="lg" className="gap-2">
                <Link to={user ? "/assistant" : "/auth"}>
                  Open Assistant <ExternalLink className="size-4" />
                </Link>
              </Button>
            </div>
            <div className="relative">
              <div className="glass rounded-2xl p-5 border border-border/50 space-y-3">
                <div className="flex gap-3">
                  <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                    <User className="size-4 text-primary" />
                  </div>
                  <div className="bg-muted rounded-2xl rounded-tl-none px-4 py-2.5 text-sm max-w-[85%]">
                    What fertilizer should I use for wheat in sandy soil?
                  </div>
                </div>
                <div className="flex gap-3 justify-end">
                  <div className="bg-primary/15 rounded-2xl rounded-tr-none px-4 py-2.5 text-sm max-w-[85%]">
                    For wheat in sandy soil, apply a balanced NPK fertilizer (20-20-20) at sowing, then top-dress with urea at tillering stage. Also add organic compost to improve water retention.
                  </div>
                  <div className="size-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <Bot className="size-4 text-emerald-400" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="size-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                    <User className="size-4 text-primary" />
                  </div>
                  <div className="bg-muted rounded-2xl rounded-tl-none px-4 py-2.5 text-sm max-w-[85%]">
                    How to prevent rust disease in wheat?
                  </div>
                </div>
                <div className="flex gap-3 justify-end">
                  <div className="bg-primary/15 rounded-2xl rounded-tr-none px-4 py-2.5 text-sm max-w-[85%]">
                    Use resistant varieties, apply fungicides like propiconazole at early stages, and ensure proper crop rotation with non-host crops.
                  </div>
                  <div className="size-8 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <Bot className="size-4 text-emerald-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* CROP GALLERY */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl sm:text-4xl font-bold"
          >
            Crops We <span className="text-gradient">Support</span>
          </motion.h2>
          <p className="text-muted-foreground mt-3">From Rabi grains to Kharif paddies — calibrated for Pakistan&apos;s fields.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CROPS.map((c, i) => (
            <motion.div
              key={c.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              whileHover={{ y: -8 }}
              className="group relative overflow-hidden rounded-3xl glass"
            >
              <div className="aspect-square overflow-hidden">
                <motion.img
                  src={c.img}
                  alt={`${c.name} crop`}
                  loading="lazy"
                  width={800}
                  height={800}
                  className="size-full object-cover"
                  whileHover={{ scale: 1.1 }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-background via-background/80 to-transparent">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-lg">{c.name}</h3>
                    <p className="text-xs text-muted-foreground">{c.note}</p>
                  </div>
                  <motion.div
                    animate={{ rotate: [0, 12, -8, 0] }}
                    transition={{ duration: 4, repeat: Infinity, delay: i * 0.3 }}
                  >
                    <Wheat className="size-5 text-primary" />
                  </motion.div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="grid lg:grid-cols-3 gap-6">
          {[
            { icon: Brain, title: "Smart Predictions", body: "Random-Forest style model trained on weather and soil features predicts yield in tons/ha, kg/acre, and mann/acre." },
            { icon: CloudSun, title: "Auto Weather", body: "One click to fetch live temperature, humidity, and rainfall using your location and Open-Meteo." },
            { icon: LineChart, title: "Dashboard & History", body: "Track every prediction, see yield trends, and export your data anytime." },
          ].map((f, i) => (
            <motion.div key={f.title}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              whileHover={{ y: -6 }}
              className="glass rounded-2xl p-8"
            >
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: i * 0.4 }}
                className="inline-flex rounded-xl bg-primary/15 p-3 mb-4"
              >
                <f.icon className="size-7 text-primary" />
              </motion.div>
              <h3 className="font-semibold text-xl mb-2">{f.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* TECHNOLOGY STACK */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-bold">
            Powered <span className="text-gradient">By</span>
          </h2>
          <p className="text-muted-foreground mt-3">Modern technologies powering CropYieldAI</p>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
          {TECH_STACK.map((tech, i) => (
            <motion.div
              key={tech.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
              whileHover={{ y: -6, scale: 1.03 }}
              className="glass rounded-2xl p-6 text-center"
            >
              <div className="inline-flex rounded-xl bg-primary/10 p-3 mb-3">
                <tech.icon className="size-6 text-primary" />
              </div>
              <div className="font-semibold text-sm">{tech.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* SUPERVISOR */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="glass rounded-3xl p-8 lg:p-12 text-center max-w-2xl mx-auto border border-primary/10"
        >
          <div className="inline-flex items-center justify-center size-16 rounded-full bg-primary/10 mb-5">
            <User className="size-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold mb-1">Supervisor</h2>
          <div className="text-xl font-semibold text-gradient mb-2">Mr. Ali Imran</div>
          <p className="text-muted-foreground text-sm mb-1">University of Agriculture Faisalabad</p>
          <p className="text-muted-foreground text-sm">Sub Campus Toba Tek Singh</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary">
            <Sprout className="size-3.5" />
            FYP Supervisor
          </div>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="border-t mt-10">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-xl font-bold mb-1">CropYieldAI</h3>
              <p className="text-sm text-muted-foreground mb-4">
                AI-Based Crop Yield Prediction Using Weather and Soil Data
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <Link to="/about" className="hover:text-primary transition-colors">About</Link>
                <Link to="/predict" className="hover:text-primary transition-colors">Predict</Link>
                <Link to="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
                <Link to="/assistant" className="hover:text-primary transition-colors">Assistant</Link>
              </div>
            </div>
            <div className="md:text-right">
              <p className="text-sm font-medium mb-1">Developed by</p>
              <p className="text-base font-semibold">Muhammad Nadeem</p>
              <p className="text-sm text-muted-foreground mb-1">BS Computer Science</p>
              <p className="text-sm text-muted-foreground">University of Agriculture Faisalabad</p>
              <p className="text-sm text-muted-foreground">Sub Campus Toba Tek Singh</p>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t text-center text-sm text-muted-foreground">
            © {new Date().getFullYear()} CropYieldAI. All Rights Reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
