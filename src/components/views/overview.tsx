"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Rocket,
  Target,
} from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { fetchLabs, fetchModules, fetchMyProgress } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DIFFICULTY_LABEL, type Lab, type Module, type UserProgress } from "@/lib/types";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

export function OverviewView() {
  const { user } = useAuth();
  const [modules, setModules] = useState<Module[] | null>(null);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [progress, setProgress] = useState<UserProgress[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mods, labRows, prog] = await Promise.all([
          fetchModules(),
          fetchLabs(),
          fetchMyProgress(),
        ]);
        if (cancelled) return;
        setModules(mods);
        setLabs(labRows);
        setProgress(prog);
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
  if (!modules) return <ViewSkeleton rows={3} />;

  const completedIds = new Set(
    progress.filter((p) => p.is_completed).map((p) => p.module_id)
  );
  const completedCount = completedIds.size;
  const total = modules.length;
  const percent = total > 0 ? Math.round((completedCount / total) * 100) : 0;
  const nextModule =
    modules.find((m) => !completedIds.has(m.id)) ?? modules[0] ?? null;

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ??
    user?.email?.split("@")[0] ??
    "learner";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Welcome back, {displayName} 👋
          </h1>
          <p className="mt-1.5 text-muted-foreground">
            {percent === 100
              ? "You've completed the whole track — impressive!"
              : "Pick up where you left off and keep the momentum going."}
          </p>
        </div>
        <Button asChild>
          <Link
            href={
              nextModule
                ? `/dashboard/learn/${nextModule.id}`
                : "/dashboard/curriculum"
            }
          >
            <Rocket />
            {nextModule ? "Continue learning" : "Browse curriculum"}
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <Target className="size-4 text-primary" />
              Course progress
            </CardDescription>
            <CardTitle className="text-3xl">
              {percent}
              <span className="text-lg font-medium text-muted-foreground">
                %
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={percent} aria-label={`${percent}% complete`} />
            <p className="mt-2 text-xs text-muted-foreground">
              {completedCount} of {total} modules completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <BookOpen className="size-4 text-blue-500" />
              Modules
            </CardDescription>
            <CardTitle className="text-3xl">{total}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Beginner → advanced, each with What / Why / How
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2">
              <FlaskConical className="size-4 text-violet-500" />
              Interactive labs
            </CardDescription>
            <CardTitle className="text-3xl">{labs.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Hands-on topologies paired with modules
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Continue learning */}
      {nextModule && (
        <Card className="mt-8 overflow-hidden border-primary/30 bg-primary/[0.04] shadow-md dark:bg-primary/[0.08]">
          <CardContent className="flex flex-wrap items-center justify-between gap-5 p-6">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant="info">Up next</Badge>
                <Badge variant="outline">
                  {DIFFICULTY_LABEL[nextModule.difficulty_level]}
                </Badge>
                {completedIds.has(nextModule.id) && (
                  <Badge variant="success">
                    <CheckCircle2 className="size-3" />
                    Completed
                  </Badge>
                )}
              </div>
              <h2 className="text-lg font-semibold tracking-tight">
                Module {nextModule.order_index}: {nextModule.title}
              </h2>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                {nextModule.what_is_it}
              </p>
            </div>
            <Button asChild>
              <Link href={`/dashboard/learn/${nextModule.id}`}>
                Open lesson
                <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Curriculum preview */}
      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">
          Your curriculum
        </h2>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/curriculum">
            View all
            <ArrowRight />
          </Link>
        </Button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {modules.slice(0, 4).map((module) => {
          const done = completedIds.has(module.id);
          return (
            <Link key={module.id} href={`/dashboard/learn/${module.id}`}>
              <Card className="h-full transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">
                      {module.order_index}
                    </span>
                    {done && (
                      <CheckCircle2 className="size-4.5 text-emerald-500" />
                    )}
                  </div>
                  <CardTitle className="text-base">{module.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {module.what_is_it}
                  </p>
                  <div className="mt-3">
                    <Badge variant="secondary">
                      {DIFFICULTY_LABEL[module.difficulty_level]}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
