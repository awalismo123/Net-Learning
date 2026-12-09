"use client";

import { CheckCircle2, Lightbulb, RotateCcw, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


export type ChallengeResult =
  | { status: "idle" }
  | { status: "success"; message: string }
  | { status: "failure"; message: string; dropAt?: string };

export interface MissionControlProps {
  mission: string;
  hints: string[];
  /** How many hints are currently revealed. */
  hintsRevealed: number;
  onShowHint: () => void;
  onTestFix: () => void;
  onResetChallenge: () => void;
  result: ChallengeResult;
  /** True while a test is being evaluated (kept for future async use). */
  testing?: boolean;
}

/**
 * Phase 3B "Mission Control" panel: shows the goal, reveals hints one by one,
 * and lets the learner test their fix. Result banners are encouraging and
 * jargon-free.
 */
export function MissionControl({
  mission,
  hints,
  hintsRevealed,
  onShowHint,
  onTestFix,
  onResetChallenge,
  result,
  testing = false,
}: MissionControlProps) {
  const visibleHints = hints.slice(0, hintsRevealed);
  const hasMoreHints = hintsRevealed < hints.length;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Wrench className="size-4.5" aria-hidden />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base">Mission Control</CardTitle>
                <Badge variant="warning">Break &amp; Fix</Badge>
              </div>
              <CardDescription className="mt-1 text-sm leading-relaxed text-foreground/80">
                {mission}
              </CardDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onShowHint}
              disabled={!hasMoreHints}
            >
              <Lightbulb className="size-4" aria-hidden />
              {hasMoreHints
                ? hintsRevealed === 0
                  ? "Show hint"
                  : "Show another hint"
                : "No more hints"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetChallenge}
            >
              <RotateCcw className="size-4" aria-hidden />
              Reset challenge
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onTestFix}
              disabled={testing}
              className="min-w-[130px]"
            >
              <CheckCircle2 className="size-4" aria-hidden />
              Test My Fix!
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        {visibleHints.length > 0 && (
          <div className="space-y-2">
            {visibleHints.map((hint, index) => (
              <div
                key={`${index}-${hint.slice(0, 24)}`}
                className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-sm"
              >
                <Lightbulb
                  className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden
                />
                <p className="text-foreground/90">{hint}</p>
              </div>
            ))}
          </div>
        )}

        {result.status === "success" && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-4"
          >
            <p className="text-base font-semibold text-emerald-800 dark:text-emerald-300">
              🎉 Network Fixed! You successfully routed the packet.
            </p>
            <p className="mt-1 text-sm leading-relaxed text-emerald-900/80 dark:text-emerald-100/80">
              {result.message}
            </p>
          </div>
        )}

        {result.status === "failure" && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-4"
          >
            <p className="text-base font-semibold text-amber-900 dark:text-amber-200">
              Not quite there yet.
            </p>
            <p className="mt-1 text-sm leading-relaxed text-amber-900/80 dark:text-amber-100/80">
              {result.message}
            </p>
          </div>
        )}

        {result.status === "idle" && visibleHints.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Tip: click a device to change its settings, or drag a cable between
            two devices to connect them. When you think it&apos;s fixed, press{" "}
            <span className="font-medium text-foreground">Test My Fix!</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
