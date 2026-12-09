import Link from "next/link";
import { CheckCircle2, Compass, HelpCircle, Play, Sparkles } from "lucide-react";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthForm } from "@/components/auth-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const PROMISES = [
  { icon: HelpCircle, text: "Plain-English definitions — zero jargon" },
  { icon: Compass, text: "Real-world analogies that make it click" },
  { icon: Play, text: "Interactive visuals for every concept" },
];

/** Shared split-screen shell for /login and /signup. */
export function AuthScreen({ mode }: { mode: "login" | "signup" }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Branding panel */}
      <div className="bg-grid relative hidden flex-col justify-between overflow-hidden bg-muted/50 p-10 lg:flex dark:bg-muted/20">
        <div className="relative">
          <Logo />
        </div>

        <div className="relative max-w-md">
          <Badge variant="info" className="mb-5">
            <Sparkles className="size-3.5" />
            The 3-Step Visual Method
          </Badge>
          <h2 className="text-3xl font-semibold tracking-tight">
            {mode === "login"
              ? "Pick up exactly where you left off."
              : "Every concept, taught three ways."}
          </h2>
          <ul className="mt-8 space-y-4">
            {PROMISES.map((p) => (
              <li key={p.text} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <p.icon className="size-4" />
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">
                  {p.text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-emerald-500" />
          Beginner-friendly · Visual-first · Lab-backed
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between p-4 lg:hidden">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
          <Card className="w-full max-w-md border-none shadow-none sm:shadow-lg sm:border">
            <CardContent className="p-6 sm:p-8">
              <AuthForm mode={mode} />
            </CardContent>
          </Card>
        </div>
        <div className="pb-6 text-center text-xs text-muted-foreground lg:hidden">
          <Link href="/" className="hover:text-foreground">
            ← Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
