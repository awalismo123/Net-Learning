"use client";

import { useMemo, useState } from "react";
import { Search, SearchX } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GlossaryTerm } from "@/lib/types";

export function GlossaryExplorer({ terms }: { terms: GlossaryTerm[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return terms;
    return terms.filter(
      (t) =>
        t.term.toLowerCase().includes(q) ||
        t.definition.toLowerCase().includes(q) ||
        (t.example ?? "").toLowerCase().includes(q)
    );
  }, [query, terms]);

  return (
    <div>
      <div className="relative mt-6">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search terms — try “packet”, “IP”, “DNS”…"
          className="h-11 pl-9"
          aria-label="Search glossary"
        />
      </div>

      <p className="mt-3 text-sm text-muted-foreground">
        {filtered.length} of {terms.length} terms
      </p>

      {filtered.length === 0 ? (
        <Card className="mt-6">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <SearchX className="size-7 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No terms match “{query}”. Try a different word.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {filtered.map((term) => (
            <Card key={term.id} className="h-fit">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{term.term}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {term.definition}
                </p>
                {term.example && (
                  <CardDescription className="mt-3 rounded-lg bg-muted/60 p-3 text-xs">
                    <span className="font-medium text-foreground">
                      Example:{" "}
                    </span>
                    {term.example}
                  </CardDescription>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
