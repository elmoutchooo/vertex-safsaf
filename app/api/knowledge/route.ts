import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { knowledgeBase } from "@/db/schema";
import { requireAdminApi } from "@/lib/authz";
import { cleanText, positiveId } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdminApi();
    const entries = await getDb().select().from(knowledgeBase).orderBy(desc(knowledgeBase.updatedAt)).limit(500);
    return Response.json({ entries });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to load the knowledge base." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminApi();
    const raw = await request.text();
    if (raw.length > 750000) return Response.json({ error: "Document trop volumineux." }, { status: 413 });
    const body = JSON.parse(raw) as Record<string, unknown>;
    if (typeof body.content === "string" && body.content.length > 120000) return Response.json({ error: "Maximum 120 000 caractères. Aucun texte n’a été enregistré." }, { status: 400 });
    const title = cleanText(body.title, 160);
    const category = cleanText(body.category, 80) || "General";
    const content = cleanText(body.content, 120000);
    if (!title || !content) return Response.json({ error: "Title and content are required." }, { status: 400 });
    const [entry] = await getDb().insert(knowledgeBase).values({ title, category, content, published: body.published !== false }).returning();
    return Response.json({ entry }, { status: 201 });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to create this knowledge entry." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdminApi();
    const raw = await request.text();
    if (raw.length > 750000) return Response.json({ error: "Document trop volumineux." }, { status: 413 });
    const body = JSON.parse(raw) as Record<string, unknown>;
    if (typeof body.content === "string" && body.content.length > 120000) return Response.json({ error: "Maximum 120 000 caractères. Aucun texte n’a été enregistré." }, { status: 400 });
    const id = positiveId(body.id);
    if (!id) return Response.json({ error: "Invalid knowledge entry." }, { status: 400 });
    const values: { title?: string; category?: string; content?: string; published?: boolean; updatedAt: string } = { updatedAt: new Date().toISOString() };
    if (body.title !== undefined) {
      const title = cleanText(body.title, 160);
      if (!title) return Response.json({ error: "Title cannot be empty." }, { status: 400 });
      values.title = title;
    }
    if (body.category !== undefined) values.category = cleanText(body.category, 80) || "General";
    if (body.content !== undefined) {
      const content = cleanText(body.content, 120000);
      if (!content) return Response.json({ error: "Content cannot be empty." }, { status: 400 });
      values.content = content;
    }
    if (body.published !== undefined) values.published = Boolean(body.published);
    const [entry] = await getDb().update(knowledgeBase).set(values).where(eq(knowledgeBase.id, id)).returning();
    return entry ? Response.json({ entry }) : Response.json({ error: "Knowledge entry not found." }, { status: 404 });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to update this knowledge entry." }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdminApi();
    const id = positiveId(new URL(request.url).searchParams.get("id"));
    if (!id) return Response.json({ error: "Invalid knowledge entry." }, { status: 400 });
    const [deleted] = await getDb().delete(knowledgeBase).where(eq(knowledgeBase.id, id)).returning({ id: knowledgeBase.id });
    return deleted ? Response.json({ ok: true }) : Response.json({ error: "Knowledge entry not found." }, { status: 404 });
  } catch (error) {
    if (error instanceof Response) return error;
    return Response.json({ error: "Unable to delete this knowledge entry." }, { status: 400 });
  }
}
