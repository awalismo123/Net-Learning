"use client";

import { useCallback, useEffect, useState } from "react";
import { Library } from "lucide-react";

import { fetchGlossary } from "@/lib/api";
import { GlossaryExplorer } from "@/components/glossary-explorer";
import { Badge } from "@/components/ui/badge";
import type { GlossaryTerm } from "@/lib/types";
import { LoadError, ViewSkeleton } from "@/components/views/shared";

export function GlossaryView() {
  const [terms, setTerms] = useState<GlossaryTerm[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await fetchGlossary();
        if (cancelled) return;
        setTerms(rows);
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
  if (!terms) return <ViewSkeleton rows={4} />;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Glossary
        </h1>
        <Badge variant="outline">
          <Library className="size-3.5" />
          Plain English only
        </Badge>
      </div>
      <p className="mt-1.5 text-muted-foreground">
        Every networking term you&apos;ll meet on the path — defined the way we
        teach everything else: simply.
      </p>

      <GlossaryExplorer terms={terms} />
    </div>
  );
}
