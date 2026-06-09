import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { GraduationCap, User, BookOpen, Cpu, Workflow, School } from "lucide-react";

export const Route = createFileRoute("/_authenticated/about")({
  head: () => ({ meta: [{ title: "About — CropYieldAI" }] }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 space-y-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-4xl font-bold text-gradient mb-2">About CropYieldAI</h1>
        <p className="text-muted-foreground">AI-Based Crop Yield Prediction Using Weather and Soil Data</p>
      </motion.div>

      <Section icon={BookOpen} title="Project Overview">
        CropYieldAI helps farmers and agronomists estimate crop yield based on weather conditions
        (temperature, humidity, rainfall) and soil nutrients (N, P, K, pH). A calibrated machine-learning
        style model produces yield in tons/hectare, kg/acre and mann/acre with category guidance.
      </Section>

      <Section icon={Workflow} title="Objectives">
        <ul className="list-disc pl-5 space-y-1">
          <li>Provide accurate, instant yield predictions for major Pakistani crops</li>
          <li>Help farmers plan fertilizer use and crop selection</li>
          <li>Track predictions over time and reveal seasonal trends</li>
          <li>Offer an AI assistant for crop management & disease prevention</li>
        </ul>
      </Section>

      <Section icon={Cpu} title="Technologies Used">
        <div className="flex flex-wrap gap-2">
          {["React","TypeScript","TailwindCSS","Framer Motion","Recharts","TanStack Router","Lovable Cloud","Postgres","AI Gateway","Open-Meteo"].map(t => (
            <span key={t} className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">{t}</span>
          ))}
        </div>
      </Section>

      <Section icon={Workflow} title="ML Workflow">
        <ol className="relative border-l-2 border-primary/30 pl-6 space-y-4">
          {["Collect crop, weather & soil inputs","Normalize features against per-crop ideal ranges","Compute weighted gaussian fit (Random-Forest-style)","Output yield + production + category","Save & visualize trends"].map((s, i) => (
            <li key={i} className="relative">
              <div className="absolute -left-[31px] top-1 size-4 rounded-full bg-primary" />
              <p>{s}</p>
            </li>
          ))}
        </ol>
      </Section>

      <div className="grid md:grid-cols-2 gap-4">
        <Card icon={School} title="University">
          University of Agriculture Faisalabad<br />
          <span className="text-muted-foreground">Sub Campus Toba Tek Singh</span>
        </Card>
        <Card icon={GraduationCap} title="Student">
          Muhammad Nadeem<br />
          <span className="text-muted-foreground">BS Computer Science · Final Year Project</span>
        </Card>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children }: any) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass rounded-2xl p-6">
      <h2 className="text-xl font-semibold flex items-center gap-2 mb-3"><Icon className="size-5 text-primary" /> {title}</h2>
      <div className="text-sm leading-relaxed text-foreground/80">{children}</div>
    </motion.section>
  );
}
function Card({ icon: Icon, title, children }: any) {
  return (
    <div className="glass rounded-2xl p-6">
      <Icon className="size-7 text-primary mb-3" />
      <h3 className="font-semibold mb-1">{title}</h3>
      <div className="text-sm">{children}</div>
    </div>
  );
}
