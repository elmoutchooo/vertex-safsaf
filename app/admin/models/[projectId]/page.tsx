import { notFound, redirect } from "next/navigation";
import { ModelUnitMapper } from "@/components/ModelUnitMapper";
import { requireAdminPage } from "@/lib/authz";
import { getAdminSnapshot } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AdminModelMapperPage({ params }: { params: Promise<{ projectId: string }> }) {
  const admin = await requireAdminPage();
  if (!admin) redirect("/admin");
  const projectId = Number((await params).projectId);
  if (!Number.isInteger(projectId) || projectId <= 0) notFound();
  const data = await getAdminSnapshot();
  const project = data.projects.find((item) => item.id === projectId);
  const model = data.media.find((item) => item.projectId === projectId && item.kind === "PLAN_3D");
  if (!project || !model) notFound();
  const units = data.units.filter((unit) => unit.projectId === projectId).map((unit) => ({
    id: unit.id,
    unitNumber: unit.unitNumber,
    type: unit.type,
    floor: unit.floor,
    surface: unit.surface,
    status: unit.status,
    modelNode: unit.modelNode,
  }));
  return <ModelUnitMapper project={{ id: project.id, name: project.name, slug: project.slug }} modelUrl={model.url} initialUnits={units} />;
}
