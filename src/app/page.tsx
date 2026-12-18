import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Library() {
  const recipes = await db.recipe.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, attribution: true, status: true },
  });

  if (recipes.length === 0) {
    return (
      <div className="py-20 text-center">
        <h1 className="font-serif text-4xl">Your recipe box is empty</h1>
        <p className="mt-3 text-black/60">Scan a handwritten card or upload a PDF to start.</p>
        <Link href="/recipes/new" className="mt-6 inline-block text-accent underline">
          Add your first recipe
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-serif text-4xl">Recipe box</h1>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.map((r) => (
          <li key={r.id}>
            <Link
              href={`/recipes/${r.id}`}
              className="block rounded-lg border border-black/10 bg-white p-5 hover:shadow"
            >
              <h2 className="font-serif text-xl">{r.title}</h2>
              {r.attribution && <p className="mt-1 text-sm text-black/60">{r.attribution}</p>}
              {r.status === "DRAFT" && (
                <span className="mt-3 inline-block text-xs uppercase tracking-wide text-accent">
                  Draft — needs review
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
