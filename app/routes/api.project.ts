import type { Route } from './+types/api.project';
import { getDb } from '~/lib/db.server';
import { getProject, listPledges } from '~/lib/queries.server';

/** Read-only JSON: GET /api/projects/:id with its pledges. */
export async function loader({ params }: Route.LoaderArgs) {
  const id = Number(params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ message: 'No project found with this id!' }, { status: 404 });
  }
  const db = await getDb();
  const project = await getProject(db, id);
  if (!project)
    return Response.json({ message: 'No project found with this id!' }, { status: 404 });
  const pledges = await listPledges(db, id);
  return Response.json({ project, pledges });
}
