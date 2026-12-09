"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  MousePointerClick,
  Trophy,
  Wrench,
} from "lucide-react";

import { fetchLabs, fetchModules, fetchMyProgress, saveModuleProgress } from "@/lib/api";
import { SimulatorLab } from "@/components/simulator/SimulatorLab";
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
import {
  derivePingEndpoints,
  isTopology,
} from "@/lib/simulator/lesson-simulations";
import { DIFFICULTY_LABEL, type Lab, type Module } from "@/lib/types";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

/** Success criteria render as one checklist row per line. */
function criteriaItems(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * The "Free Build Sandbox" lab is the one lab where the canvas is fully
 * editable (Phase 3A): drag devices, connect cables, configure IPs.
 */
const SANDBOX_LAB_ID = "00000000-0000-4000-8000-000000000104";

type LabKind = "guided" | "sandbox" | "challenge";

function labKind(lab: Lab): LabKind {
  if (lab.lab_type === "challenge") return "challenge";
  if (lab.lab_type === "sandbox" || lab.id === SANDBOX_LAB_ID) return "sandbox";
  return "guided";
}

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

  const handleChallengeSolved = useCallback(async (moduleId: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      next.add(moduleId);
      return next;
    });
    try {
      await saveModuleProgress(moduleId, true);
    } catch {
      // Progress is a nice-to-have; the local celebration already happened.
    }
  }, []);

  const moduleById = useMemo(
    () => new Map(modules.map((m) => [m.id, m])),
    [modules]
  );

  if (error) return <LoadError message={error} onRetry={retry} />;
  if (!labs) return <ViewSkeleton rows={4} />;

  const guidedLabs = labs.filter((l) => labKind(l) !== "challenge");
  const challenges = labs.filter((l) => labKind(l) === "challenge");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Interactive Labs
          </h1>
          <p className="mt-1.5 max-w-2xl text-muted-foreground">
            Play each network step by step, read the plain-English narration,
            and tick off the success criteria when the concept clicks.
          </p>
        </div>
        <Badge variant="info">
          <Activity className="size-3.5" />
          {labs.length} {labs.length === 1 ? "live simulation" : "live simulations"}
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
        <div className="mt-8 space-y-14">
          <section aria-labelledby="guided-labs-heading">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                <FlaskConical className="size-4.5" aria-hidden />
              </span>
              <div>
                <h2 id="guided-labs-heading" className="text-lg font-semibold">
                  Guided Labs
                </h2>
                <p className="text-sm text-muted-foreground">
                  Step through each simulation and watch the network in action.
                </p>
              </div>
            </div>

            <div className="space-y-8">
              {guidedLabs.map((lab) => {
                const labModule =
                  lab.modules ?? moduleById.get(lab.module_id) ?? null;
                const topology = isTopology(lab.initial_topology_json)
                  ? lab.initial_topology_json
                  : null;
                const endpoints = topology
                  ? derivePingEndpoints(topology)
                  : null;
                const criteria = criteriaItems(lab.success_criteria);
                const kind = labKind(lab);

                return (
                  <div
                    key={lab.id}
                    className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]"
                  >
                    {/* The simulation itself */}
                    <div className="min-w-0">
                      {topology ? (
                        <SimulatorLab
                          topology={topology}
                          sourceId={endpoints?.sourceId ?? ""}
                          destinationId={endpoints?.destinationId ?? ""}
                          editable={kind === "sandbox"}
                        />
                      ) : (
                        <Card className="h-full">
                          <CardContent className="flex h-full flex-col items-center justify-center gap-2 py-12 text-center">
                            <MousePointerClick className="size-8 text-muted-foreground" />
                            <p className="font-medium">
                              Topology not ready yet
                            </p>
                            <p className="max-w-sm text-sm text-muted-foreground">
                              This lab&apos;s saved topology is in an older
                              format — it will play here as soon as it is
                              updated.
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </div>

                    {/* Lab brief: title + success checklist */}
                    <Card className="h-fit">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex size-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                            <FlaskConical className="size-4.5" aria-hidden />
                          </span>
                          <div className="flex items-center gap-2">
                            {kind === "sandbox" && (
                              <Badge variant="info">Sandbox</Badge>
                            )}
                            {labModule && (
                              <Badge variant="secondary">
                                Module {labModule.order_index}
                              </Badge>
                            )}
                          </div>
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
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Success criteria
                        </p>
                        <ul className="mt-2 space-y-2">
                          {criteria.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2 text-sm leading-snug"
                            >
                              <CheckCircle2
                                className="mt-0.5 size-4 shrink-0 text-emerald-500"
                                aria-hidden
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        {topology && (
                          <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                              <GitBranch className="size-3.5" aria-hidden />
                              {topology.devices.length} devices ·{" "}
                              {topology.links.length} links
                            </span>
                          </div>
                        )}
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
                  </div>
                );
              })}
            </div>
          </section>

          {challenges.length > 0 && (
            <section aria-labelledby="challenges-heading">
              <div className="mb-6 flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Wrench className="size-4.5" aria-hidden />
                </span>
                <div>
                  <h2 id="challenges-heading" className="text-lg font-semibold">
                    Break &amp; Fix Challenges
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Something is broken. Find the problem, fix it, and test your
                    repair.
                  </p>
                </div>
              </div>

              <div className="space-y-8">
                {challenges.map((lab) => {
                  const labModule =
                    lab.modules ?? moduleById.get(lab.module_id) ?? null;
                  const topology = isTopology(lab.initial_topology_json)
                    ? lab.initial_topology_json
                    : null;
                  const endpoints = topology
                    ? derivePingEndpoints(topology)
                    : null;
                  const targetSourceId =
                    lab.target_source_id ?? endpoints?.sourceId ?? "";
                  const targetDestinationId =
                    lab.target_destination_id ?? endpoints?.destinationId ?? "";
                  const hints = Array.isArray(lab.hints) ? lab.hints : [];
                  const solved = completedIds.has(lab.module_id);

                  return (
                    <div key={lab.id} className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-semibold">
                            {lab.title}
                          </h3>
                          {labModule && (
                            <Badge variant="secondary">
                              {labModule.title}
                            </Badge>
                          )}
                          {solved && (
                            <Badge variant="success">
                              <Trophy className="size-3" aria-hidden />
                              Solved
                            </Badge>
                          )}
                        </div>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/dashboard/learn/${lab.module_id}`}>
                            Review lesson
                            <ArrowRight />
                          </Link>
                        </Button>
                      </div>

                      {topology ? (
                        <SimulatorLab
                          topology={topology}
                          sourceId={targetSourceId}
                          destinationId={targetDestinationId}
                          editable
                          challenge={{
                            mission:
                              lab.mission ??
                              "Fix the network so the ping reaches the other computer.",
                            hints,
                            targetSourceId,
                            targetDestinationId,
                            onSolved: () =>
                              void handleChallengeSolved(lab.module_id),
                          }}
                        />
                      ) : (
                        <Card>
                          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                            <MousePointerClick className="size-8 text-muted-foreground" />
                            <p className="font-medium">Topology not ready yet</p>
                            <p className="max-w-sm text-sm text-muted-foreground">
                              This challenge&apos;s topology is in an older
                              format — it will play here as soon as it is
                              updated.
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
