import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Network,
  Play,
  Sparkles,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn, Stagger, StaggerItem } from "@/components/motion";

const STEPS = [
  {
    step: "1",
    label: "WHAT is it?",
    icon: HelpCircle,
    accent: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-500/10",
    description:
      "A simple English definition — no jargon, no textbooks. If a 12-year-old can't follow it, we rewrite it.",
  },
  {
    step: "2",
    label: "WHY do we need it?",
    icon: Compass,
    accent: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-500/10",
    description:
      "A real-world analogy you already understand — postal mail, highways, restaurant waiters — mapped onto networking.",
  },
  {
    step: "3",
    label: "HOW does it work?",
    icon: Play,
    accent: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-500/10",
    description:
      "Watch it move. Interactive animations and practical labs let you poke, break, and fix real network behavior.",
  },
];

// Evaluated once at build time (safe for static prerendering).
const YEAR = new Date().getFullYear();

const TOPICS = [
  "What is a Network?",
  "IP Addresses",
  "Packets & Frames",
  "Routers & Switches",
  "TCP/IP & the OSI Model",
  "DNS",
  "Subnetting",
  "DHCP",
  "Firewalls",
  "VLANs",
];

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Start learning</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
          <div className="relative mx-auto max-w-6xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28">
            <div className="mx-auto max-w-3xl text-center">
              <FadeIn>
                <Badge variant="info" className="mb-5 px-3 py-1 text-sm">
                  <Sparkles className="size-3.5" />
                  The 3-Step Visual Method
                </Badge>
              </FadeIn>
              <FadeIn delay={0.08}>
                <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
                  Learn networking the way your brain{" "}
                  <span className="text-primary">actually learns</span>.
                </h1>
              </FadeIn>
              <FadeIn delay={0.16}>
                <p className="mt-6 text-lg leading-relaxed text-muted-foreground sm:text-xl">
                  Net-Learning takes you from complete beginner to advanced
                  network engineer — every single concept explained with a
                  simple definition, a real-world analogy, and an interactive
                  visual you can play with.
                </p>
              </FadeIn>
              <FadeIn delay={0.24}>
                <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                  <Button size="lg" asChild>
                    <Link href="/signup">
                      Start the curriculum
                      <ArrowRight />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link href="/login">I already have an account</Link>
                  </Button>
                </div>
              </FadeIn>
            </div>

            {/* Visual: the three steps */}
            <Stagger className="mt-16 grid gap-5 md:grid-cols-3">
              {STEPS.map((s) => (
                <StaggerItem key={s.step}>
                  <Card className="h-full shadow-md">
                    <CardContent className="flex h-full flex-col gap-4 p-6">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex size-10 items-center justify-center rounded-lg ${s.bg}`}
                        >
                          <s.icon className={`size-5 ${s.accent}`} />
                        </span>
                        <span className="text-sm font-medium text-muted-foreground">
                          Step {s.step}
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold tracking-tight">
                        {s.label}
                      </h2>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {s.description}
                      </p>
                    </CardContent>
                  </Card>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Topics */}
        <section className="border-t bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <FadeIn>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    A curriculum that builds on itself
                  </h2>
                  <p className="mt-2 text-muted-foreground">
                    Beginner fundamentals first — then labs, protocols, and
                    real topologies.
                  </p>
                </div>
                <Badge variant="outline" className="px-3 py-1">
                  <BookOpen className="size-3.5" />
                  Structured learning path
                </Badge>
              </div>
            </FadeIn>
            <Stagger className="flex flex-wrap gap-2.5">
              {TOPICS.map((t) => (
                <StaggerItem key={t}>
                  <span className="inline-flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:border-primary/40 hover:text-primary">
                    <Network className="size-3.5 text-primary" />
                    {t}
                  </span>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Labs teaser */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <FadeIn>
            <Card className="overflow-hidden shadow-lg">
              <div className="grid md:grid-cols-2">
                <div className="flex flex-col justify-center gap-5 p-8 sm:p-10">
                  <Badge variant="success" className="w-fit">
                    <FlaskConical className="size-3.5" />
                    Interactive Labs
                  </Badge>
                  <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                    Don&apos;t just read about packets — send them yourself.
                  </h2>
                  <p className="text-muted-foreground">
                    Every module pairs with a hands-on lab on a visual network
                    topology. Break the link, watch the traffic reroute, fix
                    the misconfiguration — that&apos;s how concepts stick.
                  </p>
                  <Button className="w-fit" asChild>
                    <Link href="/signup">
                      Create a free account
                      <ArrowRight />
                    </Link>
                  </Button>
                </div>
                <div className="bg-grid relative min-h-64 bg-muted/60">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex size-14 items-center justify-center rounded-xl border bg-background shadow-lg">
                          <Lightbulb className="size-6 text-amber-500" />
                        </div>
                        <span className="text-xs font-medium">Laptop</span>
                      </div>
                      <div className="h-px w-16 border-t border-dashed border-primary/60" />
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex size-14 items-center justify-center rounded-xl border bg-primary text-primary-foreground shadow-lg">
                          <Network className="size-6" />
                        </div>
                        <span className="text-xs font-medium">Router</span>
                      </div>
                      <div className="h-px w-16 border-t border-dashed border-primary/60" />
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex size-14 items-center justify-center rounded-xl border bg-background shadow-lg">
                          <FlaskConical className="size-6 text-violet-500" />
                        </div>
                        <span className="text-xs font-medium">Lab</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </FadeIn>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <Logo />
          <p>© {YEAR} Net-Learning. Learn visually.</p>
        </div>
      </footer>
    </div>
  );
}
