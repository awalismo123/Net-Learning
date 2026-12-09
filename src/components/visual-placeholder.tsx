"use client";

import { motion } from "framer-motion";
import { Boxes, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";

/**
 * The dedicated large container where interactive diagrams, animations and
 * React Flow topologies will be mounted in Phase 2.
 */
export function VisualPlaceholder({ title }: { title: string }) {
  return (
    <div className="bg-grid relative flex min-h-[420px] flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-primary/35 bg-muted/30 p-8 text-center">
      {/* Floating decorative nodes */}
      <motion.div
        aria-hidden
        className="absolute left-8 top-8 size-3 rounded-full bg-primary/40"
        animate={{ y: [0, -8, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute right-12 top-16 size-2.5 rounded-full bg-violet-500/50"
        animate={{ y: [0, 10, 0], opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute bottom-10 left-16 size-2 rounded-full bg-emerald-500/50"
        animate={{ y: [0, 8, 0], opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute bottom-16 right-10 size-3.5 rounded-full bg-amber-500/40"
        animate={{ y: [0, -10, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      />

      <motion.div
        className="relative flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <Boxes className="size-8" />
      </motion.div>

      <div className="relative mt-5 space-y-2">
        <h3 className="text-lg font-semibold tracking-tight">
          Interactive visualization
        </h3>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
          This is where the animated diagram for{" "}
          <span className="font-medium text-foreground">“{title}”</span> will
          come to life — packets in motion, topologies you can drag, and labs
          you can break on purpose.
        </p>
      </div>

      <div className="relative mt-5">
        <Badge variant="info">
          <Sparkles className="size-3" />
          Phase 2 · Visual layer
        </Badge>
      </div>
    </div>
  );
}
