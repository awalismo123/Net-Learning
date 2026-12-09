"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { DeviceConfigSheet } from "@/components/simulator/DeviceConfigSheet";
import { NarrationBar } from "@/components/simulator/NarrationBar";
import { NetworkCanvas } from "@/components/simulator/NetworkCanvas";
import { PacketInspector } from "@/components/simulator/PacketInspector";
import { PacketPlayer } from "@/components/simulator/PacketPlayer";
import { simulate } from "@/lib/simulator/engine";
import { buildPlaybackFrame } from "@/lib/simulator/playback";
import type { Device, Topology } from "@/lib/simulator/types";

/** Length of one narration step at 1× speed, in milliseconds. */
const BASE_STEP_MS = 2600;

export interface SimulatorLabProps {
  topology: Topology;
  sourceId: string;
  destinationId: string;
  /** Phase 3A sandbox: editable canvas, config sheet, From/To selectors. */
  editable?: boolean;
  /** Fires once each time the ping finishes (final step = ICMP reply). */
  onSimulationComplete?: () => void;
}

/**
 * The full simulation workbench: canvas + packet player + header inspector +
 * narration. Everything is driven by the pure engine — this component only
 * handles playback state. In sandbox mode (`editable`) the learner's
 * topology is the source of truth: every device, cable, and IP edit feeds
 * straight into the next ping, and clicking a device opens its config sheet.
 */
export function SimulatorLab({
  topology,
  sourceId,
  destinationId,
  editable = false,
  onSimulationComplete,
}: SimulatorLabProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  // ---- Sandbox state (Phase 3A) ----
  const [sandboxTopology, setSandboxTopology] = useState<Topology>(topology);
  const [sandboxSource, setSandboxSource] = useState(sourceId);
  const [sandboxDestination, setSandboxDestination] = useState(destinationId);
  const [configDeviceId, setConfigDeviceId] = useState<string | null>(null);

  const activeTopology = editable ? sandboxTopology : topology;

  // Ping endpoints in the sandbox: always point at real, different PCs.
  const pcs = useMemo(
    () => activeTopology.devices.filter((d) => d.kind === "pc"),
    [activeTopology]
  );
  const effectiveSource = editable
    ? pcs.some((p) => p.id === sandboxSource)
      ? sandboxSource
      : (pcs[0]?.id ?? "")
    : sourceId;
  const effectiveDestination = editable
    ? pcs.some((p) => p.id === sandboxDestination) &&
      sandboxDestination !== effectiveSource
      ? sandboxDestination
      : (pcs.find((p) => p.id !== effectiveSource)?.id ?? "")
    : destinationId;

  const steps = useMemo(
    () => simulate(activeTopology, effectiveSource, effectiveDestination),
    [activeTopology, effectiveSource, effectiveDestination]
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
        ? buildPlaybackFrame(
            activeTopology,
            effectiveSource,
            effectiveDestination,
            current
          )
        : null,
    [activeTopology, effectiveSource, effectiveDestination, current]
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

  // ---- Sandbox edits (Phase 3A) ----

  /** Any structural edit restarts the story — the network changed. */
  const commitTopology = useCallback((next: Topology) => {
    setSandboxTopology(next);
    setStepIndex(0);
    setPlaying(false);
  }, []);

  /** Restore the lab's original starting topology (sandbox). */
  const handleResetTopology = useCallback(() => {
    setSandboxTopology(topology);
    setSandboxSource(sourceId);
    setSandboxDestination(destinationId);
    setStepIndex(0);
    setPlaying(false);
  }, [topology, sourceId, destinationId]);

  /** Config-sheet edits apply to the Topology immediately. */
  const handleDeviceChange = useCallback((next: Device) => {
    setSandboxTopology((prev) => ({
      ...prev,
      devices: prev.devices.map((d) => (d.id === next.id ? next : d)),
    }));
    setStepIndex(0);
    setPlaying(false);
  }, []);

  // Derived (not stored): closes itself if the device is deleted.
  const configDevice = editable
    ? (activeTopology.devices.find((d) => d.id === configDeviceId) ?? null)
    : null;

  // From/To dropdowns: never let both hold the same PC (self-ping is
  // useless), and restart the story when they change.
  const handleSourceChange = useCallback((id: string) => {
    setSandboxSource(id);
    setSandboxDestination((prev) => (prev === id ? "" : prev));
    setStepIndex(0);
    setPlaying(false);
  }, []);

  const handleDestinationChange = useCallback((id: string) => {
    setSandboxDestination(id);
    setSandboxSource((prev) => (prev === id ? "" : prev));
    setStepIndex(0);
    setPlaying(false);
  }, []);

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
          topology={activeTopology}
          editable={editable}
          onTopologyChange={editable ? commitTopology : undefined}
          onResetTopology={editable ? handleResetTopology : undefined}
          onNodeClick={editable ? (d) => setConfigDeviceId(d.id) : undefined}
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
          editable={editable}
          pcs={pcs.map((p) => ({ id: p.id, name: p.name }))}
          sourceId={effectiveSource}
          destinationId={effectiveDestination}
          onSourceChange={handleSourceChange}
          onDestinationChange={handleDestinationChange}
        />
      </div>

      <DeviceConfigSheet
        device={configDevice}
        onDeviceChange={handleDeviceChange}
        onClose={() => setConfigDeviceId(null)}
      />
    </section>
  );
}
