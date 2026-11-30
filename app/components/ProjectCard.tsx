import { Link } from 'react-router';
import type { ProjectSummary } from '~/lib/queries.server';
import { categoryLabel, hueFor, isOpen } from '~/lib/text';
import { FundingBar, FundingFacts } from './Funding';

/** Generative cover art: no image hosting, no broken thumbnails, unique per project. */
export function Cover({ name, category }: { name: string; category: string }) {
  const hue = hueFor(name);
  return (
    <div
      className="cover"
      data-category={category}
      aria-hidden="true"
      style={{ '--hue': hue, '--hue2': (hue + 70) % 360 } as React.CSSProperties}
    >
      <span className="cover__glyph">{name.trim().charAt(0).toUpperCase()}</span>
    </div>
  );
}

export function ProjectCard({ project }: { project: ProjectSummary }) {
  const open = isOpen(project.deadline);
  const titleId = `project-${project.id}-title`;
  return (
    <article className="project-card" aria-labelledby={titleId} data-open={open}>
      <Cover name={project.name} category={project.category} />
      <div className="project-card__body">
        <p className="project-card__meta">
          <span className="chip">{categoryLabel(project.category)}</span>
          {open ? null : <span className="chip chip--ended">Ended</span>}
        </p>
        <h3 id={titleId} className="project-card__title">
          <Link to={`/project/${project.id}`} className="card-link">
            {project.name}
          </Link>
        </h3>
        <p className="project-card__tagline">{project.tagline}</p>
        <p className="project-card__by muted">by {project.creatorName}</p>
        <FundingBar raised={project.raised} goal={project.neededFunding} />
        <FundingFacts
          raised={project.raised}
          goal={project.neededFunding}
          backers={project.backers}
          deadline={project.deadline}
        />
      </div>
    </article>
  );
}
