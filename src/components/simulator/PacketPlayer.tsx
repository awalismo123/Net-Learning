"use client";

import type { KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const SPEED_OPTIONS = [0.5, 1, 2];

export interface PacketPlayerProps {
  /** 0-based index of the current step. */
  stepIndex: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  onPlayPause: () => void;
  onStepForward: () => void;
  onStepBack: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  /** Sandbox mode: affects button gating and endpoint picker default. */
  editable?: boolean;
  /** Show the From / To ping selectors. Defaults to `editable`. */
  showEndpoints?: boolean;
  /** PCs available to ping from/to (sandbox). */
  pcs?: { id: string; name: string }[];
  sourceId?: string;
  destinationId?: string;
  onSourceChange?: (id: string) => void;
  onDestinationChange?: (id: string) => void;
}

/**
 * Playback transport: Send Ping / Pause, Step Forward, Step Back, Reset,
 * and a 0.5x / 1x / 2x speed selector. Fully keyboard operable —
 * Arrow Left / Right also step through the simulation. In the sandbox it
 * also shows the From / To dropdowns that pick which PCs ping each other.
 */
export function PacketPlayer({
  stepIndex,
  totalSteps,
  isPlaying,
  speed,
  onPlayPause,
  onStepForward,
  onStepBack,
  onReset,
  onSpeedChange,
  editable = false,
  showEndpoints,
  pcs = [],
  sourceId,
  destinationId,
  onSourceChange,
  onDestinationChange,
}: PacketPlayerProps) {
  const showEndpointPicker = showEndpoints ?? editable;
  const atStart = stepIndex <= 0;
  const atEnd = stepIndex >= totalSteps - 1;

  const playLabel = isPlaying
    ? "Pause"
    : atStart || atEnd
      ? "Send Ping"
      : "Resume";

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      onStepForward();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      onStepBack();
    }
  };

  const selectClass =
    "h-9 max-w-[160px] rounded-lg border bg-background px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div
      className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-sm"
      onKeyDown={handleKeyDown}
    >
      {showEndpointPicker && (
        <div
          role="group"
          aria-label="Ping from and to"
          className="flex flex-wrap items-center gap-2"
        >
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="ping-from"
              className="text-xs font-semibold text-muted-foreground"
            >
              From:
            </label>
            <select
              id="ping-from"
              className={selectClass}
              value={sourceId ?? ""}
              onChange={(e) => onSourceChange?.(e.target.value)}
            >
              {pcs.length === 0 && <option value="">No computers yet</option>}
              {pcs.map((pc) => (
                <option key={pc.id} value={pc.id}>
                  {pc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="ping-to"
              className="text-xs font-semibold text-muted-foreground"
            >
              To:
            </label>
            <select
              id="ping-to"
              className={selectClass}
              value={destinationId ?? ""}
              onChange={(e) => onDestinationChange?.(e.target.value)}
            >
              {pcs.length === 0 && <option value="">No computers yet</option>}
              {pcs.length === 1 && (
                <option value="" disabled>
                  Add one more computer
                </option>
              )}
              {pcs.length > 1 &&
                pcs.map((pc) => (
                  <option key={pc.id} value={pc.id}>
                    {pc.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      )}

      <div
        role="group"
        aria-label="Playback controls"
        className="flex flex-wrap items-center gap-2"
      >
        <Button
          onClick={onPlayPause}
          disabled={totalSteps === 0 || (editable && pcs.length < 2)}
          className="min-w-[128px]"
        >
          {isPlaying ? (
            <>
              <Pause className="size-4" /> Pause
            </>
          ) : (
            <>
              <Play className="size-4" /> {playLabel}
            </>
          )}
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onStepBack}
          disabled={atStart}
          aria-label="Step back"
          title="Step back (←)"
        >
          <ArrowLeft className="size-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onStepForward}
          disabled={atEnd}
          aria-label="Step forward"
          title="Step forward (→)"
        >
          <ArrowRight className="size-4" />
        </Button>

        <Button
          variant="outline"
          size="icon"
          onClick={onReset}
          disabled={atStart && !isPlaying}
          aria-label="Reset to the beginning"
          title="Reset"
        >
          <RotateCcw className="size-4" />
        </Button>
      </div>

      <div
        role="group"
        aria-label="Playback speed"
        className="ml-auto flex overflow-hidden rounded-lg border"
      >
        {SPEED_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onSpeedChange(option)}
            aria-pressed={speed === option}
            className={cn(
              "px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              speed === option
                ? "bg-primary text-primary-foreground"
                : "bg-background text-muted-foreground hover:bg-muted"
            )}
          >
            {option}×
          </button>
        ))}
      </div>
    </div>
  );
}
