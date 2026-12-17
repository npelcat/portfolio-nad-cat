import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { COMMUNE_SEARCH_LIMITS } from "@/lib/commune-search-limits";
import { searchCommunes, type CommuneMatch } from "@/lib/communes";

const querySchema = z
  .string()
  .trim()
  .min(COMMUNE_SEARCH_LIMITS.min)
  .max(COMMUNE_SEARCH_LIMITS.max);

export async function GET(request: NextRequest) {
  const query = querySchema.safeParse(request.nextUrl.searchParams.get("q"));
  if (!query.success) {
    return NextResponse.json({ error: "Recherche invalide" }, { status: 400 });
  }

  const result = await searchCommunes(query.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Recherche indisponible" },
      { status: 502 },
    );
  }

  const communes: CommuneMatch[] = result.data.map(({ name, code, department }) => ({
    name,
    code,
    department,
  }));
  return NextResponse.json({ communes });
}
