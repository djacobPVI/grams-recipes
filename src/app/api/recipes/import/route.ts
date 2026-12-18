import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { saveOriginal, ALLOWED_TYPES } from "@/lib/storage";
import { transcribe, structure, type SourcePage } from "@/lib/extract";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_BYTES = 20 * 1024 * 1024;

/**
 * POST /api/recipes/import
 * multipart/form-data:
 *   files: one or more images / PDFs (in page order)
 *   mode:  "as_written" | "structured"
 * Returns the new DRAFT recipe id.
 */
export async function POST(req: Request) {
  const form = await req.formData();
  const mode = form.get("mode") === "structured" ? "structured" : "as_written";
  const files = form.getAll("files").filter((f): f is File => f instanceof File);

  if (files.length === 0) {
    return NextResponse.json({ error: "Add at least one image or PDF." }, { status: 400 });
  }
  for (const f of files) {
    if (!ALLOWED_TYPES.includes(f.type)) {
      return NextResponse.json({ error: `Unsupported file: ${f.name}` }, { status: 400 });
    }
    if (f.size > MAX_BYTES) {
      return NextResponse.json({ error: `File too large: ${f.name}` }, { status: 400 });
    }
  }

  const pages: SourcePage[] = await Promise.all(
    files.map(async (f) => ({ data: Buffer.from(await f.arrayBuffer()), mimeType: f.type })),
  );
  const paths = await Promise.all(pages.map((p) => saveOriginal(p.data, p.mimeType)));

  const t = await transcribe(pages);
  const s = mode === "structured" ? await structure(t) : null;

  const recipe = await db.recipe.create({
    data: {
      title: s?.title ?? t.title,
      description: s?.description ?? null,
      attribution: t.attribution,
      yield: s?.yield ?? null,
      prepMinutes: s?.prepMinutes ?? null,
      cookMinutes: s?.cookMinutes ?? null,
      originalText: t.text,
      notes: t.notes,
      displayMode: s ? "STRUCTURED" : "AS_WRITTEN",
      sources: {
        create: paths.map((path, i) => ({ path, page: i + 1, mimeType: pages[i].mimeType })),
      },
      ingredients: s
        ? { create: s.ingredients.map((ing, i) => ({ ...ing, position: i })) }
        : undefined,
      steps: s ? { create: s.steps.map((st, i) => ({ ...st, position: i })) } : undefined,
    },
  });

  return NextResponse.json({
    id: recipe.id,
    legibilityWarnings: t.legibilityWarnings,
  });
}
