import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function RecipePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { id } = await params;
  const { view } = await searchParams;

  const recipe = await db.recipe.findUnique({
    where: { id },
    include: {
      ingredients: { orderBy: { position: "asc" } },
      steps: { orderBy: { position: "asc" } },
      sources: { orderBy: { page: "asc" } },
    },
  });
  if (!recipe) notFound();

  const hasStructured = recipe.steps.length > 0;
  const showStructured =
    hasStructured && (view ? view === "structured" : recipe.displayMode === "STRUCTURED");

  return (
    <article>
      {recipe.status === "DRAFT" && (
        <p className="mb-6 rounded bg-accent/10 px-4 py-2 text-sm text-accent">
          Draft — check this against the original before saving. (Edit screen coming next.)
        </p>
      )}

      <h1 className="font-serif text-5xl">{recipe.title}</h1>
      {recipe.attribution && <p className="mt-2 text-black/60">{recipe.attribution}</p>}
      {recipe.description && <p className="mt-4 max-w-2xl text-lg">{recipe.description}</p>}

      {hasStructured && (
        <div className="mt-6 flex gap-2 text-sm">
          <a
            href="?view=structured"
            className={`rounded-full px-3 py-1 ${showStructured ? "bg-ink text-white" : "border"}`}
          >
            Structured
          </a>
          <a
            href="?view=original"
            className={`rounded-full px-3 py-1 ${!showStructured ? "bg-ink text-white" : "border"}`}
          >
            As written
          </a>
        </div>
      )}

      <div className="mt-10 grid gap-10 md:grid-cols-[1fr_2fr]">
        {showStructured ? (
          <>
            <section>
              <h2 className="font-serif text-2xl">Ingredients</h2>
              {recipe.yield && <p className="text-sm text-black/60">{recipe.yield}</p>}
              <ul className="mt-4 space-y-2">
                {recipe.ingredients.map((ing) => (
                  <li key={ing.id} className={ing.inferred ? "italic text-black/60" : ""}>
                    <strong>{[ing.quantity, ing.unit].filter(Boolean).join(" ")}</strong>{" "}
                    {ing.item}
                    {ing.note && <span className="block text-sm text-black/50">{ing.note}</span>}
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="font-serif text-2xl">Preparation</h2>
              <ol className="mt-4 space-y-6">
                {recipe.steps.map((s, i) => (
                  <li key={s.id}>
                    <h3 className="text-sm font-bold uppercase tracking-wide">Step {i + 1}</h3>
                    <p className="mt-1 text-lg leading-relaxed">{s.text}</p>
                    {s.inferred && (
                      <p className="mt-1 text-sm italic text-accent">
                        Suggested — not in the original{s.note ? `: ${s.note}` : ""}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </>
        ) : (
          <section className="md:col-span-2">
            <pre className="whitespace-pre-wrap font-serif text-lg leading-relaxed">
              {recipe.originalText}
            </pre>
            {recipe.notes && (
              <aside className="mt-6 border-l-4 border-accent/40 pl-4 text-black/70">
                <pre className="whitespace-pre-wrap font-serif">{recipe.notes}</pre>
              </aside>
            )}
          </section>
        )}
      </div>

      <section className="mt-16">
        <h2 className="font-serif text-2xl">Original</h2>
        <p className="text-sm text-black/60">
          {recipe.sources.length} page{recipe.sources.length === 1 ? "" : "s"} saved. (Scan viewer
          coming in Phase 1.)
        </p>
      </section>
    </article>
  );
}
