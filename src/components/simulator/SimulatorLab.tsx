"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { NetworkCanvas } from "@/components/simulator/NetworkCanvas";
import { NarrationBar } from "@/components/simulator/NarrationBar";
import { PacketInspector } from "@/components/simulator/PacketInspector";
import { PacketPlayer } from "@/components/simulator/PacketPlayer";
import { simulate } from "@/lib/simulator/engine";
import { buildPlaybackFrame } from "@/lib/simulator/playback";
import type { Topology } from "@/lib/simulator/types";

/** Length of one narration step at 1× speed, in milliseconds. */
const BASE_STEP_MS = 2600;

export interface SimulatorLabProps {
  topology: Topology;
  sourceId: string;
  destinationId: string;
  /** Fires once each time the ping finishes (final step = ICMP reply). */
  onSimulationComplete?: () => void;
}

/**
 * The full simulation workbench: canvas + packet player + header inspector +
 * narration. Everything is driven by the pure engine — this component only
 * handles playback state.
 */
export function SimulatorLab({
  topology,
  sourceId,
  destinationId,
  onSimulationComplete,
}: SimulatorLabProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const steps = useMemo(
    () => simulate(topology, sourceId, destinationId),
    [topology, sourceId, destinationId]
  );
  const totalSteps = steps.length;
  const currentIndex = Math.min(stepIndex, totalSteps - 1);
  const current = steps[currentIndex];

  // Celebrate — once per finished run — when the ping makes it home.
  const finishedRunRef = useRef<typeof steps | null>(null);

  useEffect(() => {
    if (currentIndex < totalSteps - 1) {
      finishedRunRef.current = null;
      return;
    }
    const last = steps[totalSteps - 1];
    if (finishedRunRef.current === steps || last?.kind !== "icmp-reply") {
      return;
    }
    finishedRunRef.current = steps;
    toast.success("Simulation Complete!", {
      description: "The ping reached its destination and came all the way back.",
    });
    onSimulationComplete?.();
  }, [currentIndex, totalSteps, steps, onSimulationComplete]);

  const frame = useMemo(
    () =>
      current
        ? buildPlaybackFrame(topology, sourceId, destinationId, current)
        : null,
    [topology, sourceId, destinationId, current]
  );

  // Auto-advance while playing; stops on its own at the last step
  // without calling setPlaying inside the effect.
  const isPlaying = playing && currentIndex < totalSteps - 1;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(() => {
      setStepIndex((index) => Math.min(index + 1, totalSteps - 1));
    }, BASE_STEP_MS / speed);
    return () => clearTimeout(timer);
  }, [isPlaying, currentIndex, speed, totalSteps]);

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      setPlaying(false);
      return;
    }
    // "Send Ping" from the start — or from the end, restart the story.
    setStepIndex((index) => (index >= totalSteps - 1 ? 0 : index));
    setPlaying(true);
  }, [isPlaying, totalSteps]);

  const handleStepForward = useCallback(() => {
    setPlaying(false);
    setStepIndex((index) => Math.min(index + 1, totalSteps - 1));
  }, [totalSteps]);

  const handleStepBack = useCallback(() => {
    setPlaying(false);
    setStepIndex((index) => Math.max(index - 1, 0));
  }, []);

  const handleReset = useCallback(() => {
    setPlaying(false);
    setStepIndex(0);
  }, []);

  const handleSpeedChange = useCallback((next: number) => {
    setSpeed(next);
  }, []);

  if (!current || !frame) {
    return null;
  }

  return (
    <section
      aria-label="Network simulation"
      className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_auto_auto]"
    >
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <NetworkCanvas
          topology={topology}
          editable={false}
          activeEdges={frame.activeEdges}
          senderId={frame.senderId}
          receiverId={frame.receiverId}
          drop={frame.drop}
          animKey={current.stepNumber}
          durationSec={BASE_STEP_MS / 1000 / speed}
        />
      </div>

      <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <PacketInspector step={current} />
      </div>

      <div className="lg:col-start-1 lg:row-start-2">
        <NarrationBar step={current} totalSteps={totalSteps} />
      </div>

      <div className="lg:col-start-1 lg:row-start-3">
        <PacketPlayer
          stepIndex={currentIndex}
          totalSteps={totalSteps}
          isPlaying={isPlaying}
          speed={speed}
          onPlayPause={handlePlayPause}
          onStepForward={handleStepForward}
          onStepBack={handleStepBack}
          onReset={handleReset}
          onSpeedChange={handleSpeedChange}
        />
      </div>
    </section>
  );
}
