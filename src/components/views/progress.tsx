"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, CalendarCheck, ListChecks, Trophy } from "lucide-react";

import { fetchModules, fetchMyProgress } from "@/lib/api";
import { CompleteToggle } from "@/components/complete-toggle";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress as ProgressBar } from "@/components/ui/progress";
import { DIFFICULTY_LABEL, type Module, type UserProgress } from "@/lib/types";
import { cn } from "@/lib/utils";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ProgressView() {
  const [modules, setModules] = useState<Module[] | null>(null);
  const [rows, setRows] = useState<UserProgress[]>([]);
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
        setRows(prog);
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
  if (!modules) return <ViewSkeleton rows={5} />;

  const byModule = new Map(rows.map((p) => [p.module_id, p]));
  const completedCount = rows.filter((p) => p.is_completed).length;
  const percent =
    modules.length > 0
      ? Math.round((completedCount / modules.length) * 100)
      : 0;

  const visited = rows
    .filter((p) => p.last_visited)
    .sort(
      (a, b) =>
        new Date(b.last_visited).getTime() - new Date(a.last_visited).getTime()
    );
  const lastActivity = visited[0]?.last_visited ?? null;

  function handleToggle(moduleId: string, next: boolean) {
    setRows((prev) => {
      const existing = prev.find((p) => p.module_id === moduleId);
      if (existing) {
        return prev.map((p) =>
          p.module_id === moduleId
            ? {
                ...p,
                is_completed: next,
                last_visited: new Date().toISOString(),
              }
            : p
        );
      }
      return [
        ...prev,
        {
          user_id: "",
          module_id: moduleId,
          is_completed: next,
          last_visited: new Date().toISOString(),
        },
      ];
    });
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          My Progress
        </h1>
        <p className="mt-1.5 text-muted-foreground">
          Every module you finish is saved to your account automatically.
        </p>
      </div>

      {/* Summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card className="sm:col-span-2">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Trophy className="size-4 text-amber-500" />
              Overall completion
            </CardDescription>
            <CardTitle className="text-3xl">
              {percent}
              <span className="text-lg font-medium text-muted-foreground">
                %
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ProgressBar value={percent} aria-label={`${percent}% complete`} />
            <p className="mt-2 text-xs text-muted-foreground">
              {completedCount} of {modules.length} modules
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <CalendarCheck className="size-4 text-emerald-500" />
              Last activity
            </CardDescription>
            <CardTitle className="text-base">
              {lastActivity ? formatDate(lastActivity) : "No visits yet"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Open any lesson to refresh your streak.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Per-module checklist */}
      <div className="mt-8 flex items-center gap-2">
        <ListChecks className="size-4.5 text-primary" />
        <h2 className="text-lg font-semibold tracking-tight">
          Module checklist
        </h2>
      </div>

      <Card className="mt-4">
        <CardContent className="divide-y p-0">
          {modules.map((module) => {
            const row = byModule.get(module.id);
            const done = row?.is_completed ?? false;
            return (
              <div
                key={module.id}
                className={cn(
                  "flex flex-wrap items-center gap-3 px-5 py-4",
                  done && "bg-emerald-50/[0.4] dark:bg-emerald-500/[0.05]"
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold",
                    done
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {module.order_index}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {module.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary" className="text-[10px]">
                      {DIFFICULTY_LABEL[module.difficulty_level]}
                    </Badge>
                    {row?.last_visited && (
                      <span>Visited {formatDate(row.last_visited)}</span>
                    )}
                  </div>
                </div>

                <CompleteToggle
                  moduleId={module.id}
                  initialCompleted={done}
                  size="sm"
                  onChange={(next) => handleToggle(module.id, next)}
                />
              </div>
            );
          })}

          {modules.length === 0 && (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">
              <Award className="mx-auto mb-2 size-6" />
              No modules available yet.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
