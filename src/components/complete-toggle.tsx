"use client";

import { useState, useTransition } from "react";
import { Check, CheckCircle2, Loader2 } from "lucide-react";

import { saveModuleProgress } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Optimistic "mark as complete" toggle backed by the user_progress table.
 * `onChange` lets the parent view update its own progress state.
 */
export function CompleteToggle({
  moduleId,
  initialCompleted,
  size = "default",
  className,
  onChange,
}: {
  moduleId: string;
  initialCompleted: boolean;
  size?: "default" | "sm";
  className?: string;
  onChange?: (completed: boolean) => void;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !completed;
    setCompleted(next); // optimistic
    onChange?.(next);
    startTransition(async () => {
      try {
        await saveModuleProgress(moduleId, next);
      } catch {
        setCompleted(!next); // roll back on failure
        onChange?.(!next);
      }
    });
  }

  return (
    <Button
      onClick={toggle}
      disabled={pending}
      size={size}
      variant={completed ? "outline" : "default"}
      className={cn(
        completed &&
          "border-emerald-500/50 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-500/10",
        className
      )}
    >
      {pending ? (
        <Loader2 className="animate-spin" />
      ) : completed ? (
        <Check />
      ) : (
        <CheckCircle2 />
      )}
      {completed ? "Completed" : "Mark as complete"}
    </Button>
  );
}
