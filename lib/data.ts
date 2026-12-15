import { ensureTargaTour } from "./ensure-targa-tour";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { cache } from "react";
import { readPublicCache, writePublicCache } from "./public-read-cache";
import { getDb } from "@/db";
import { amenities, hotspots, knowledgeBase, leads, projectAmenities, projectMedia, projects, scenes, tours, units, unitTourTemplates } from "@/db/schema";

export type ProjectCardData = typeof projects.$inferSelect & { availableUnits: number; totalUnits: number; minSurface?: number; maxSurface?: number; maxBedrooms?: number };

export async function listPublishedProjects(): Promise<ProjectCardData[]> {
  const cached = readPublicCache<ProjectCardData[]>("projects");
  if (cached) return cached;
  try {
    const db = getDb();
    const rows = await db.select().from(projects).where(eq(projects.published, true)).orderBy(desc(projects.featured), desc(projects.createdAt));
    if (!rows.length) return [];
    const counts = await db.select({ projectId: units.projectId, total: sql<number>`count(*)`, available: sql<number>`sum(case when ${units.status} = 'AVAILABLE' then 1 else 0 end)`, minSurface: sql<number>`min(${units.surface})`, maxSurface: sql<number>`max(${units.surface})`, maxBedrooms: sql<number>`max(${units.bedrooms})` }).from(units).where(inArray(units.projectId, rows.map((row) => row.id))).groupBy(units.projectId);
    const byProject = new Map(counts.map((row) => [row.projectId, row]));
    return writePublicCache("projects", rows.map((project) => ({
      ...project,
      startingPrice: project.startingPrice,
      totalUnits: Number(byProject.get(project.id)?.total || 0),
      availableUnits: Number(byProject.get(project.id)?.available || 0),
      minSurface: Number(byProject.get(project.id)?.minSurface || 0),
      maxSurface: Number(byProject.get(project.id)?.maxSurface || 0),
      maxBedrooms: Number(byProject.get(project.id)?.maxBedrooms || 0),
    })));
  } catch {
    return [];
  }
}

export async function getFeaturedModelProject() {
  try {
    const db = getDb();
    const [row] = await db.select({
      id: projects.id,
      name: projects.name,
      slug: projects.slug,
      location: projects.location,
      coverImage: projects.coverImage,
      modelTitle: projectMedia.title,
      modelUrl: projectMedia.url,
    }).from(projectMedia).innerJoin(projects, eq(projectMedia.projectId, projects.id)).where(and(eq(projectMedia.kind, "PLAN_3D"), eq(projects.published, true))).orderBy(desc(projects.featured), asc(projectMedia.sortOrder)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

export async function getFeaturedTourProject() {
  try {
    const db = getDb();
    const [row] = await db.select({
      id: projects.id,
      name: projects.name,
      slug: projects.slug,
      coverImage: projects.coverImage,
    }).from(tours).innerJoin(projects, eq(tours.projectId, projects.id)).innerJoin(scenes, eq(scenes.tourId, tours.id)).where(and(eq(tours.published, true), eq(projects.published, true))).orderBy(desc(projects.featured), desc(projects.createdAt)).limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

// Request-local memoization shares metadata/page queries without caching live
// availability between visitors or admin updates.
async function loadProjectBySlug(slug: string, includeDraft = false, attempt = 0) {
  try {
    const db = getDb();
    const [project] = await db.select().from(projects).where(includeDraft ? eq(projects.slug, slug) : and(eq(projects.slug, slug), eq(projects.published, true))).limit(1);
    if (!project) return null;
    const [unitRows, mediaRows, amenityRows, tourRows] = await db.batch([
      db.select().from(units).where(eq(units.projectId, project.id)).orderBy(asc(units.unitNumber)),
      db.select().from(projectMedia).where(eq(projectMedia.projectId, project.id)).orderBy(asc(projectMedia.sortOrder)),
      db.select({ id: amenities.id, name: amenities.name, icon: amenities.icon }).from(projectAmenities).innerJoin(amenities, eq(projectAmenities.amenityId, amenities.id)).where(eq(projectAmenities.projectId, project.id)),
      db.select().from(tours).where(and(eq(tours.projectId, project.id), includeDraft ? eq(tours.projectId, project.id) : and(eq(tours.published, true), sql`exists (select 1 from scenes_360 where tour_id = ${tours.id})`))).limit(1),
    ]);
    // Reserved and sold homes never expose their price publicly.
    return { ...project, startingPrice: project.startingPrice, units: includeDraft ? unitRows : unitRows.map(publicUnitPrice), media: mediaRows, amenities: amenityRows, tour: tourRows[0] ?? null };
  } catch (error) {
    if (attempt === 0) return loadProjectBySlug(slug, includeDraft, 1);
    console.error("Public project read failed", slug, error);
    throw error;
  }
}

export const getProjectBySlug = cache(async (slug: string, includeDraft = false) => {
  if (includeDraft) return loadProjectBySlug(slug, true);
  const key = `project:${slug}`;
  const hit = readPublicCache<NonNullable<Awaited<ReturnType<typeof loadProjectBySlug>>>>(key);
  return hit ?? writePublicCache(key, await loadProjectBySlug(slug));
});

type ModelRead = { id: number; name: string; coverImage: string | null; model: { url: string; title: string }; units: Pick<typeof units.$inferSelect, "id" | "unitNumber" | "type" | "floor" | "surface" | "price" | "status" | "modelNode" | "floorPlan" | "tourUrl">[]; hasTour: boolean };
export const getModelByProjectSlug = cache(async (slug: string) => {
  const cached = readPublicCache<ModelRead>(`model:${slug}`);
  if (cached) return cached;
  const db = getDb();
  const [row] = await db.select({ project: { id: projects.id, name: projects.name, coverImage: projects.coverImage }, model: { url: projectMedia.url, title: projectMedia.title } }).from(projectMedia).innerJoin(projects, eq(projectMedia.projectId, projects.id)).where(and(eq(projects.slug, slug), eq(projects.published, true), eq(projectMedia.kind, "PLAN_3D"))).orderBy(asc(projectMedia.sortOrder)).limit(1);
  if (!row) return null;
  const [unitRows, tourRows] = await db.batch([
  db.select({ id: units.id, unitNumber: units.unitNumber, type: units.type, floor: units.floor, surface: units.surface, price: units.price, status: units.status, modelNode: units.modelNode, floorPlan: units.floorPlan, tourUrl: units.tourUrl }).from(units).where(eq(units.projectId, row.project.id)).orderBy(asc(units.unitNumber)),
  db.select({ id: tours.id }).from(tours).innerJoin(scenes, eq(scenes.tourId, tours.id)).where(and(eq(tours.projectId, row.project.id), eq(tours.published, true))).orderBy(asc(tours.id)).limit(1),
  ]);
  return writePublicCache(`model:${slug}`, { ...row.project, model: row.model, units: unitRows.map(publicUnitPrice), hasTour: Boolean(tourRows[0]) });
});

export async function getTourByProjectSlug(slug: string) {
  try {
    if (slug === "targa-island") await ensureTargaTour();
    const db = getDb();
    const [row] = await db.select({ project: { id: projects.id, name: projects.name, slug: projects.slug }, tour: tours }).from(tours).innerJoin(projects, eq(tours.projectId, projects.id)).where(and(eq(projects.slug, slug), eq(projects.published, true), eq(tours.published, true))).orderBy(asc(tours.id)).limit(1);
    if (!row) return null;
    const { project, tour } = row;
    const sceneRows = await db.select().from(scenes).where(eq(scenes.tourId, tour.id)).orderBy(asc(scenes.sortOrder));
    const hotspotRows = sceneRows.length ? await db.select().from(hotspots).where(inArray(hotspots.sceneId, sceneRows.map((scene) => scene.id))) : [];
    return { project: { id: project.id, name: project.name, slug: project.slug }, tour, scenes: sceneRows.map((scene) => ({ ...scene, hotspots: hotspotRows.filter((hotspot) => hotspot.sceneId === scene.id) })) };
  } catch {
    return null;
  }
}

export async function getAdminSnapshot() {
  await ensureTargaTour();
  const db = getDb();
  const [projectRows, unitRows, tourRows, sceneRows, hotspotRows, mediaRows, leadRows, knowledgeRows, templateRows] = await Promise.all([
    db.select().from(projects).orderBy(desc(projects.updatedAt)),
    db.select().from(units).orderBy(desc(units.updatedAt)),
    db.select().from(tours).orderBy(desc(tours.updatedAt)),
    db.select().from(scenes).orderBy(asc(scenes.sortOrder)),
    db.select().from(hotspots).orderBy(desc(hotspots.updatedAt)),
    db.select().from(projectMedia).orderBy(asc(projectMedia.sortOrder)),
    db.select().from(leads).orderBy(desc(leads.createdAt)).limit(500),
    db.select().from(knowledgeBase).orderBy(desc(knowledgeBase.updatedAt)).limit(500),
    db.select().from(unitTourTemplates),
  ]);
  return { projects: projectRows, units: unitRows, tours: tourRows, scenes: sceneRows, hotspots: hotspotRows, media: mediaRows, leads: leadRows, knowledge: knowledgeRows, unitTourTemplates: templateRows };
}

/** Public pages only show the price of available homes. */
export function publicUnitPrice<T extends { price: number; status: string }>(unit: T): T {
  return unit.status === "AVAILABLE" ? unit : { ...unit, price: 0 };
}
