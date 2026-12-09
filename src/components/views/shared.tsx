"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Error card with retry for client-side data views. */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6"
    >
      <div className="flex flex-col items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-8 text-center">
        <AlertCircle className="size-7 text-destructive" />
        <div>
          <p className="font-medium">Couldn&apos;t load this page</p>
          <p className="mt-1 text-sm text-muted-foreground">{message}</p>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RefreshCw />
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

/** Standard page-head skeleton used while data loads. */
export function ViewSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6"
      aria-busy
      aria-label="Loading"
    >
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      <div className="mt-8 space-y-4">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
