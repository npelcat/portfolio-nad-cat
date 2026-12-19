"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BIODIVERSITY_PAGE } from "@/content/biodiversity";
import { COMMUNE_SEARCH_LIMITS } from "@/lib/commune-search-limits";
import type { CommuneMatch } from "@/lib/communes";

// Waits for a short pause in typing, so one search is sent per word, not per letter.
export const SEARCH_DELAY_MS = 300;

type Search =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "found"; communes: CommuneMatch[] }
  | { status: "error" };

function statusMessage(search: Search) {
  switch (search.status) {
    case "idle":
      return "";
    case "loading":
      return "Recherche en cours…";
    case "found": {
      const count = search.communes.length;
      if (count === 0) return "Aucune commune trouvée.";
      return count === 1 ? "1 commune trouvée" : `${count} communes trouvées`;
    }
    case "error":
      return "La recherche ne fonctionne pas pour le moment. Réessayez dans quelques minutes.";
  }
}

// Several communes share a name (e.g. Saint-Denis): the department tells them apart.
function communeLabel({ name, department }: CommuneMatch) {
  return department ? `${name} (${department.code} · ${department.name})` : name;
}

type CommuneSearchProps = {
  // Code of the commune shown by the page, from the URL.
  currentCode: string;
};

export default function CommuneSearch({ currentCode }: CommuneSearchProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "idle" });
  const [chosen, setChosen] = useState<CommuneMatch | null>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  // Spaces around the text do not change the search, so they must not start a new one.
  const text = query.trim();

  useEffect(() => {
    if (text.length < COMMUNE_SEARCH_LIMITS.min) return;

    // Aborting the request of an older text means its answer can never replace a newer one.
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearch({ status: "loading" });
      try {
        const response = await fetch(`/api/communes?${new URLSearchParams({ q: text })}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const { communes }: { communes: CommuneMatch[] } = await response.json();
        if (controller.signal.aborted) return;
        setSearch({ status: "found", communes });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Commune search failed:", error);
        setSearch({ status: "error" });
      }
    }, SEARCH_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
    setChosen(null);
    if (e.target.value.trim() !== text) setSearch({ status: "idle" });
  };

  const handleChoose = (commune: CommuneMatch) => {
    setQuery("");
    setSearch({ status: "idle" });
    setChosen(commune);
    statusRef.current?.focus();
  };

  // The URL changes only when the server answers, and goes back with the Back button:
  // the message stays true because it follows the URL, not the click.
  const message =
    chosen?.code === currentCode ? `Commune choisie : ${chosen.name}` : statusMessage(search);

  return (
    <div className="flex max-w-md flex-col gap-2">
      <label htmlFor="commune-search" className="text-sm font-medium">
        Rechercher une commune
      </label>
      <input
        type="search"
        id="commune-search"
        value={query}
        onChange={handleChange}
        maxLength={COMMUNE_SEARCH_LIMITS.max}
        autoComplete="off"
        placeholder="Ex. : Lyon"
        className="w-full rounded-md border border-fg-muted/70 bg-surface px-4 py-3 text-fg transition-colors placeholder:text-fg-muted hover:border-fg"
      />
      {/* Always in the page: screen readers only announce changes of a live region they already know. */}
      <p ref={statusRef} role="status" tabIndex={-1} className="min-h-5 text-sm text-fg-muted">
        {message}
      </p>
      {search.status === "found" && search.communes.length > 0 && (
        <ul className="flex flex-col gap-1">
          {search.communes.map((commune) => (
            <li key={commune.code}>
              <Link
                href={`${BIODIVERSITY_PAGE.href}?commune=${commune.code}`}
                prefetch={false}
                // Unlike onClick, not called for Ctrl/Cmd+click, which opens a new tab.
                onNavigate={() => handleChoose(commune)}
                className="block rounded-md px-2 py-2 underline-offset-4 hover:text-accent hover:underline"
              >
                {communeLabel(commune)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
