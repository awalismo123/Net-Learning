"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  FlaskConical,
  HelpCircle,
  Loader2,
  Play,
} from "lucide-react";
import { toast } from "sonner";

import {
  fetchLabs,
  fetchModule,
  fetchModules,
  fetchMyProgress,
  saveModuleProgress,
} from "@/lib/api";
import { CompleteToggle } from "@/components/complete-toggle";
import { VisualPlaceholder } from "@/components/visual-placeholder";
import { FadeIn } from "@/components/motion";
import { LessonSimulator } from "@/components/simulator/LessonSimulator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DIFFICULTY_LABEL, type Lab, type Module, type UserProgress } from "@/lib/types";
import {
  derivePingEndpoints,
  getLessonTopology,
} from "@/lib/simulator/lesson-simulations";
import { cn } from "@/lib/utils";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

const STEPS = [
  {
    key: "what" as const,
    number: "1",
    label: "What is it?",
    icon: HelpCircle,
    accent: "text-blue-600 dark:text-blue-400",
    bg: "bg-blue-50 dark:bg-blue-500/10",
    border: "border-blue-200/70 dark:border-blue-500/25",
  },
  {
    key: "why" as const,
    number: "2",
    label: "Why do we need it?",
    icon: Compass,
    accent: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-500/10",
    border: "border-amber-200/70 dark:border-amber-500/25",
  },
  {
    key: "how" as const,
    number: "3",
    label: "How does it work?",
    icon: Play,
    accent: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-500/10",
    border: "border-violet-200/70 dark:border-violet-500/25",
  },
] as const;

function paragraphs(text: string) {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function LessonView({ moduleId }: { moduleId: string }) {
  const [module, setModule] = useState<Module | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [progress, setProgress] = useState<UserProgress[]>([]);
  const [lab, setLab] = useState<Lab | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  // Module id whose simulation has finished (never leaks across lessons).
  const [finishedSimFor, setFinishedSimFor] = useState<string | null>(null);
  const [marking, startMarking] = useTransition();

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mod, allMods, prog, labs] = await Promise.all([
          fetchModule(moduleId),
          fetchModules(),
          fetchMyProgress(),
          fetchLabs(),
        ]);
        if (cancelled) return;
        if (!mod) {
          setNotFound(true);
          return;
        }
        setModule(mod);
        setModules(allMods);
        setProgress(prog);
        setLab(labs.find((l) => l.module_id === moduleId) ?? null);
        setError(null);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Unknown error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [moduleId, reloadKey]);

  if (error) return <LoadError message={error} onRetry={retry} />;
  if (notFound) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-semibold">Lesson not found</h1>
        <p className="mt-2 text-muted-foreground">
          This module doesn&apos;t exist (anymore).
        </p>
        <Button className="mt-6" asChild>
          <Link href="/dashboard/curriculum">Back to curriculum</Link>
        </Button>
      </div>
    );
  }
  if (!module) return <ViewSkeleton rows={3} />;

  const index = modules.findIndex((m) => m.id === module.id);
  const prev = index > 0 ? modules[index - 1] : null;
  const next =
    index >= 0 && index < modules.length - 1 ? modules[index + 1] : null;
  const progressRow = progress.find((p) => p.module_id === module.id);
  const completed = progressRow?.is_completed ?? false;

  const content: Record<(typeof STEPS)[number]["key"], string> = {
    what: module.what_is_it,
    why: module.why_we_need_it,
    how: module.how_it_works,
  };

  const simulation = getLessonTopology(moduleId);
  const simEndpoints = simulation ? derivePingEndpoints(simulation) : null;
  const simFinished = finishedSimFor === moduleId;

  function markLessonComplete() {
    startMarking(async () => {
      try {
        await saveModuleProgress(moduleId, true);
        setProgress((prevRows) => {
          const existing = prevRows.find((p) => p.module_id === moduleId);
          if (existing) {
            return prevRows.map((p) =>
              p.module_id === moduleId
                ? {
                    ...p,
                    is_completed: true,
                    last_visited: new Date().toISOString(),
                  }
                : p
            );
          }
          return [
            ...prevRows,
            {
              user_id: "",
              module_id: moduleId,
              is_completed: true,
              last_visited: new Date().toISOString(),
            },
          ];
        });
      } catch (e) {
        toast.error(
          e instanceof Error ? e.message : "Could not save your progress."
        );
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      {/* Breadcrumb / back */}
      <FadeIn>
        <Link
          href="/dashboard/curriculum"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Curriculum
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">Module {module.order_index}</Badge>
          <Badge
            variant={
              module.difficulty_level === "beginner"
                ? "success"
                : module.difficulty_level === "intermediate"
                  ? "warning"
                  : "destructive"
            }
          >
            {DIFFICULTY_LABEL[module.difficulty_level]}
          </Badge>
          {completed && <Badge variant="success">Completed</Badge>}
        </div>

        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          {module.title}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Follow the three steps below — definition, analogy, then the visual.
        </p>
      </FadeIn>

      {/* The 3-Step Visual Method */}
      <div className="mt-10 space-y-6">
        {STEPS.map((step, i) => (
          <FadeIn key={step.key} delay={i * 0.08}>
            <Card className={cn("overflow-hidden", step.border)}>
              <CardContent className="p-6 sm:p-7">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-11 items-center justify-center rounded-xl",
                      step.bg
                    )}
                  >
                    <step.icon className={cn("size-5", step.accent)} />
                  </span>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Step {step.number}
                    </span>
                    <h2 className="text-lg font-semibold tracking-tight">
                      {step.label}
                    </h2>
                  </div>
                </div>

                <div
                  className={cn(
                    "mt-5 space-y-4 text-[15px] leading-relaxed text-foreground/85",
                    step.key === "what" &&
                      "text-base font-medium text-foreground sm:text-[17px]"
                  )}
                >
                  {paragraphs(content[step.key]).map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>

                {/* Interactive simulator (Phase 2B) — or the placeholder
                    container for lessons without a mapped simulation yet. */}
                {step.key === "how" && (
                  <div className="mt-7">
                    {simulation && simEndpoints ? (
                      <LessonSimulator
                        topology={simulation}
                        sourceId={simEndpoints.sourceId}
                        destinationId={simEndpoints.destinationId}
                        onSimulationComplete={() =>
                          setFinishedSimFor(moduleId)
                        }
                      >
                        {simFinished &&
                          (completed ? (
                            <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="size-4" />
                              Lesson marked as complete.
                            </p>
                          ) : (
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                              <Button
                                onClick={markLessonComplete}
                                disabled={marking}
                              >
                                {marking ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="size-4" />
                                )}
                                Mark as Complete
                              </Button>
                              <p className="text-sm text-muted-foreground">
                                Great job — save this lesson to your progress.
                              </p>
                            </div>
                          ))}
                      </LessonSimulator>
                    ) : (
                      <VisualPlaceholder title={module.title} />
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </FadeIn>
        ))}
      </div>

      {/* Lab shortcut */}
      {lab && (
        <FadeIn delay={0.1}>
          <Card className="mt-6 border-violet-500/30 bg-violet-50/[0.4] dark:bg-violet-500/[0.07]">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400">
                  <FlaskConical className="size-5" />
                </span>
                <div>
                  <p className="font-semibold">{lab.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {lab.success_criteria}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard/labs">
                  View lab
                  <ArrowRight />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </FadeIn>
      )}

      {/* Lesson footer */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
        <CompleteToggle
          moduleId={module.id}
          initialCompleted={completed}
          onChange={(next) =>
            setProgress((prevRows) => {
              const existing = prevRows.find(
                (p) => p.module_id === module.id
              );
              if (existing) {
                return prevRows.map((p) =>
                  p.module_id === module.id
                    ? {
                        ...p,
                        is_completed: next,
                        last_visited: new Date().toISOString(),
                      }
                    : p
                );
              }
              return [
                ...prevRows,
                {
                  user_id: "",
                  module_id: module.id,
                  is_completed: next,
                  last_visited: new Date().toISOString(),
                },
              ];
            })
          }
        />

        <div className="flex items-center gap-2">
          {prev && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/dashboard/learn/${prev.id}`}>
                <ArrowLeft />
                <span className="hidden sm:inline">{prev.title}</span>
                <span className="sm:hidden">Previous</span>
              </Link>
            </Button>
          )}
          {next && (
            <Button size="sm" asChild>
              <Link href={`/dashboard/learn/${next.id}`}>
                <span className="hidden sm:inline">{next.title}</span>
                <span className="sm:hidden">Next</span>
                <ArrowRight />
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
