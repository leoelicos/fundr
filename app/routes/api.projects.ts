import type { Route } from './+types/api.projects';
import { getDb } from '~/lib/db.server';
import { parseFilters } from '~/lib/filters';
import { listProjects } from '~/lib/queries.server';

/** Read-only JSON: GET /api/projects?q=&category=&status=&sort= */
export async function loader({ request }: Route.LoaderArgs) {
  const filters = parseFilters(new URL(request.url).searchParams);
  const projects = await listProjects(await getDb(), filters);
  return Response.json(
    { count: projects.length, projects },
    { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' } },
  );
}
