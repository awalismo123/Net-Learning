"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  MousePointerClick,
} from "lucide-react";

import { fetchLabs, fetchModules, fetchMyProgress } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DIFFICULTY_LABEL, type Lab, type Module } from "@/lib/types";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

export function LabsView() {
  const [labs, setLabs] = useState<Lab[] | null>(null);
  const [modules, setModules] = useState<Module[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [labRows, mods, prog] = await Promise.all([
          fetchLabs(),
          fetchModules(),
          fetchMyProgress(),
        ]);
        if (cancelled) return;
        setLabs(labRows);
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
  if (!labs) return <ViewSkeleton rows={4} />;

  const moduleById = new Map(modules.map((m) => [m.id, m]));

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Interactive Labs
          </h1>
          <p className="mt-1.5 text-muted-foreground">
            Visual network topologies you can break, inspect, and fix. Each lab
            unlocks the theory behind it.
          </p>
        </div>
        <Badge variant="info">
          <MousePointerClick className="size-3.5" />
          Simulator ships in Phase 2
        </Badge>
      </div>

      {labs.length === 0 ? (
        <Card className="mt-8">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <FlaskConical className="size-9 text-muted-foreground" />
            <div>
              <p className="font-medium">No labs published yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Labs will appear here as each curriculum module gets its
                topology.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/dashboard/curriculum">Browse the curriculum</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {labs.map((lab) => {
            const labModule = lab.modules ?? moduleById.get(lab.module_id) ?? null;
            const nodeCount = lab.initial_topology_json?.nodes?.length ?? 0;
            const edgeCount = lab.initial_topology_json?.edges?.length ?? 0;

            return (
              <Card
                key={lab.id}
                className="flex flex-col transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                      <FlaskConical className="size-4.5" />
                    </span>
                    {labModule && (
                      <Badge variant="secondary">
                        Module {labModule.order_index}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-base">{lab.title}</CardTitle>
                  {labModule && (
                    <CardDescription>
                      {labModule.title} ·{" "}
                      {DIFFICULTY_LABEL[labModule.difficulty_level]}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Success criteria:{" "}
                    </span>
                    {lab.success_criteria}
                  </p>
                  <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <GitBranch className="size-3.5" />
                      {nodeCount} devices · {edgeCount} links
                    </span>
                  </div>
                </CardContent>
                <CardFooter className="gap-2 pt-0">
                  <Button size="sm" asChild>
                    <Link href={`/dashboard/learn/${lab.module_id}`}>
                      Open lab lesson
                      <ArrowRight />
                    </Link>
                  </Button>
                  {completedIds.has(lab.module_id) && (
                    <Badge variant="success">
                      <CheckCircle2 className="size-3" />
                      Lesson done
                    </Badge>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
