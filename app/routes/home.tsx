import { Form, Link, useNavigation, useSearchParams, useSubmit } from 'react-router';
import type { Route } from './+types/home';
import { ProjectCard } from '~/components/ProjectCard';
import { SearchIcon } from '~/components/icons';
import { CATEGORIES } from '~/lib/categories';
import { getDb } from '~/lib/db.server';
import { parseFilters, SORT_OPTIONS, STATUS_OPTIONS, withParam } from '~/lib/filters';
import { pageMeta } from '~/lib/meta';
import { listProjects, platformStats } from '~/lib/queries.server';
import { categoryLabel, formatCompactMoney, plural } from '~/lib/text';

export function meta({ loaderData }: Route.MetaArgs) {
  return pageMeta(loaderData?.activeLabel ? `Projects ${loaderData.activeLabel}` : null);
}

export async function loader({ request }: Route.LoaderArgs) {
  const filters = parseFilters(new URL(request.url).searchParams);
  const db = await getDb();
  const [projects, stats] = await Promise.all([listProjects(db, filters), platformStats(db)]);
  const activeLabel = [
    filters.category && `in ${categoryLabel(filters.category)}`,
    filters.status !== 'all' && `that are ${filters.status}`,
    filters.q && `matching “${filters.q}”`,
  ]
    .filter(Boolean)
    .join(', ');
  return { projects, stats, activeLabel, filters };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { projects, stats, activeLabel, filters } = loaderData;
  const [params] = useSearchParams();
  const navigation = useNavigation();
  const submit = useSubmit();
  const loading = navigation.state === 'loading' && navigation.location.pathname === '/';
  const filtered = Boolean(filters.category || filters.q || filters.status !== 'all');

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">Crowdfunding, minus the risk</p>
            <h1 className="hero__title" id="hero-title">
              Back small ideas. <span className="hero__accent">Watch them happen.</span>
            </h1>
            <p className="hero__lede">
              Discover indie apps, games, zines and community projects. Pledge in two taps, see the
              progress bar move instantly, and launch your own campaign in under a minute.
            </p>
            <div className="button-row">
              <a className="button" href="#projects">
                Explore projects
              </a>
              <Link className="button button--ghost" to="/profile#launch">
                Start a project
              </Link>
            </div>
            <p className="hero__note">Pledges are simulated. No card, no fees, no real money.</p>
          </div>
          <dl className="hero__stats" aria-label="Fundr so far">
            <div>
              <dt>Pledged</dt>
              <dd>{formatCompactMoney(stats.raised)}</dd>
            </div>
            <div>
              <dt>Live projects</dt>
              <dd>{stats.live}</dd>
            </div>
            <div>
              <dt>Backers</dt>
              <dd>{stats.backers}</dd>
            </div>
            <div>
              <dt>Pledges</dt>
              <dd>{stats.pledges}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="container" id="projects">
        <section className="filters" aria-label="Find a project">
          <search>
            <Form method="get" className="search" preventScrollReset>
              {filters.category ? (
                <input type="hidden" name="category" value={filters.category} />
              ) : null}
              {filters.status !== 'all' ? (
                <input type="hidden" name="status" value={filters.status} />
              ) : null}
              <div className="search__field">
                <label className="visually-hidden" htmlFor="q">
                  Search projects
                </label>
                <SearchIcon className="search__icon" />
                <input
                  className="input"
                  id="q"
                  name="q"
                  type="search"
                  defaultValue={filters.q ?? ''}
                  key={filters.q ?? ''}
                  placeholder="Search projects or creators"
                  autoComplete="off"
                  enterKeyHint="search"
                />
              </div>
              <div className="search__sort">
                <label htmlFor="sort">Sort</label>
                <select
                  id="sort"
                  name="sort"
                  className="input"
                  defaultValue={filters.sort}
                  key={filters.sort}
                  onChange={(event) =>
                    void submit(event.currentTarget.form, { preventScrollReset: true })
                  }
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <button className="button" type="submit">
                Search
              </button>
            </Form>
          </search>

          <nav aria-label="Categories" className="chip-group">
            <Link
              className="chip"
              to={withParam(params, 'category', null)}
              aria-current={!filters.category ? 'page' : undefined}
              preventScrollReset
            >
              All categories
            </Link>
            {CATEGORIES.map((c) => (
              <Link
                key={c}
                className="chip"
                to={withParam(params, 'category', c)}
                aria-current={filters.category === c ? 'page' : undefined}
                preventScrollReset
              >
                {categoryLabel(c)}
              </Link>
            ))}
          </nav>
          <nav aria-label="Campaign status" className="chip-group">
            {STATUS_OPTIONS.map((o) => (
              <Link
                key={o.value}
                className="chip chip--quiet"
                to={withParam(params, 'status', o.value === 'all' ? null : o.value)}
                aria-current={filters.status === o.value ? 'page' : undefined}
                preventScrollReset
              >
                {o.label}
              </Link>
            ))}
          </nav>
        </section>

        <div className="results-bar">
          <h2 id="results-title">{filtered ? 'Results' : 'Projects'}</h2>
          <p className="muted" role="status" aria-live="polite" aria-busy={loading}>
            {plural(projects.length, 'project')}
            {activeLabel ? ` ${activeLabel}` : ''}
            {filtered ? (
              <>
                {' · '}
                <Link to="/" preventScrollReset>
                  Clear filters
                </Link>
              </>
            ) : null}
          </p>
        </div>

        {projects.length ? (
          <ul className="project-grid" role="list" aria-labelledby="results-title">
            {projects.map((project) => (
              <li key={project.id}>
                <ProjectCard project={project} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <p className="empty__title">Nothing here yet</p>
            <p>
              {filtered
                ? 'No projects match those filters. Try another search or category.'
                : 'No projects yet. Be the first to launch one!'}
            </p>
            <Link className="button" to={filtered ? '/' : '/profile#launch'}>
              {filtered ? 'Clear filters' : 'Start a project'}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
