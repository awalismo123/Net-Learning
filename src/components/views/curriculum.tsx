"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";

import { fetchModules, fetchMyProgress } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DIFFICULTY_LABEL, type DifficultyLevel, type Module } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

const DIFFICULTY_VARIANT: Record<
  DifficultyLevel,
  "success" | "warning" | "destructive"
> = {
  beginner: "success",
  intermediate: "warning",
  advanced: "destructive",
};

export function CurriculumView() {
  const [modules, setModules] = useState<Module[] | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mods, prog] = await Promise.all([
          fetchModules(),
          fetchMyProgress(),
        ]);
        if (cancelled) return;
        setModules(mods);
        setCompletedIds(
          new Set(
            prog.filter((p) => p.is_completed).map((p) => p.module_id)
          ) as Set<string>
        );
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
  }, [reloadKey]);

  if (error) return <LoadError message={error} onRetry={retry} />;
  if (!modules) return <ViewSkeleton rows={6} />;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Curriculum
        </h1>
        <p className="mt-1.5 text-muted-foreground">
          A structured path from “what is a cable?” to confident network
          engineer. Every lesson follows the 3-Step Visual Method.
        </p>
      </div>

      <ol className="mt-8 space-y-4">
        {modules.map((module) => {
          const done = completedIds.has(module.id);
          return (
            <li key={module.id}>
              <Link href={`/dashboard/learn/${module.id}`}>
                <Card
                  className={cn(
                    "transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                    done &&
                      "border-emerald-500/30 bg-emerald-50/[0.35] dark:bg-emerald-500/[0.06]"
                  )}
                >
                  <CardContent className="flex items-start gap-4 p-5">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold",
                        done
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-primary/10 text-primary"
                      )}
                    >
                      {done ? (
                        <CheckCircle2 className="size-5" />
                      ) : (
                        module.order_index
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold tracking-tight">
                          {module.title}
                        </h2>
                        <Badge
                          variant={DIFFICULTY_VARIANT[module.difficulty_level]}
                        >
                          {DIFFICULTY_LABEL[module.difficulty_level]}
                        </Badge>
                        {done && <Badge variant="success">Completed</Badge>}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
                        {module.what_is_it}
                      </p>
                    </div>

                    <span className="mt-1 hidden shrink-0 items-center gap-1 text-sm font-medium text-primary sm:flex">
                      {done ? "Review" : "Start"}
                      <ArrowRight className="size-4" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            </li>
          );
        })}
      </ol>

      {modules.length === 0 && (
        <Card className="mt-8">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Circle className="size-8 text-muted-foreground" />
            <p className="text-muted-foreground">
              The curriculum is being loaded — check back shortly.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
