import { useState } from 'react';
import { data, Form, Link } from 'react-router';
import type { Route } from './+types/project';
import { Avatar } from '~/components/Avatar';
import { ConfirmDelete } from '~/components/ConfirmDelete';
import { ErrorSummary, FieldError, Field, SubmitButton } from '~/components/forms';
import { FundingBar, FundingFacts } from '~/components/Funding';
import { ArrowLeftIcon, HeartIcon } from '~/components/icons';
import { Cover } from '~/components/ProjectCard';
import { getDb } from '~/lib/db.server';
import { pageMeta } from '~/lib/meta';
import { createPledge, deleteProject, getProject, listPledges } from '~/lib/queries.server';
import { idParam } from '~/lib/route-utils.server';
import { redirectWithToast, requireUser, userContext } from '~/lib/session.server';
import {
  categoryLabel,
  formatLongDate,
  formatMoney,
  formatShortDate,
  isoDate,
  isOpen,
  percentFunded,
} from '~/lib/text';
import { LIMITS, parseWith, pledgeSchema } from '~/lib/validation';

const PRESETS = [10, 25, 50, 100, 250] as const;

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return pageMeta('Project not found');
  return pageMeta(loaderData.project.name, loaderData.project.tagline);
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const id = idParam(params.id);
  const db = await getDb();
  const [project, pledges] = await Promise.all([getProject(db, id), listPledges(db, id)]);
  if (!project) throw data('Not found', { status: 404 });
  const user = context.get(userContext);
  return {
    project,
    pledges,
    viewer: user ? { id: user.id, isCreator: user.id === project.creatorId } : null,
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const id = idParam(params.id);
  const user = requireUser(context.get(userContext), request);
  const form = await request.formData();
  const db = await getDb();

  if (form.get('intent') === 'delete') {
    const deleted = await deleteProject(db, id, user.id);
    if (!deleted) throw data('Forbidden', { status: 403 });
    return redirectWithToast(request, '/profile', {
      kind: 'info',
      title: 'Project deleted',
      message: 'The project and its pledges were removed.',
    });
  }

  const custom = String(form.get('amount') ?? '').trim();
  const parsed = parseWith(pledgeSchema, {
    amount: custom || String(form.get('preset') ?? ''),
    message: form.get('message'),
  });
  if (!parsed.ok) return data({ errors: parsed.errors }, { status: 400 });

  const result = await createPledge(db, {
    projectId: id,
    userId: user.id,
    amount: parsed.data.amount,
    message: parsed.data.message,
  });
  if (!result.ok) {
    if (result.reason === 'not-found') throw data('Not found', { status: 404 });
    const message =
      result.reason === 'closed'
        ? 'This campaign has ended, so it can’t take new pledges.'
        : 'You can’t back your own project.';
    return data({ errors: { form: message } }, { status: 400 });
  }
  return redirectWithToast(request, `/project/${id}#backers`, {
    kind: 'success',
    title: 'Thank you for backing this!',
    message: `You pledged ${formatMoney(parsed.data.amount)}. It’s simulated, so no money was taken.`,
    celebrate: true,
  });
}

export default function ProjectPage({ loaderData, actionData }: Route.ComponentProps) {
  const { project, pledges, viewer } = loaderData;
  const open = isOpen(project.deadline);
  const percent = percentFunded(project.raised, project.neededFunding);
  const errors = actionData?.errors;
  const [custom, setCustom] = useState('');
  const [preset, setPreset] = useState<string>('25');

  return (
    <article className="container project" aria-labelledby="project-title">
      <p className="back-link">
        <Link to="/">
          <ArrowLeftIcon />
          All projects
        </Link>
      </p>
      <div className="project__layout">
        <div className="project__main">
          <Cover name={project.name} category={project.category} />
          <header className="project__head">
            <p className="project-card__meta">
              <Link className="chip" to={`/?category=${project.category}`}>
                {categoryLabel(project.category)}
              </Link>
              {open ? null : <span className="chip chip--ended">Ended</span>}
            </p>
            <h1 id="project-title">{project.name}</h1>
            <p className="project__tagline">{project.tagline}</p>
            <p className="byline">
              <Avatar name={project.creatorName} size="s" />
              <span>
                by <strong>{project.creatorName}</strong> · launched{' '}
                <time dateTime={isoDate(project.dateCreated)}>
                  {formatLongDate(project.dateCreated)}
                </time>
              </span>
            </p>
          </header>
          <section className="project__story" aria-labelledby="story-title">
            <h2 id="story-title">About this project</h2>
            {project.description.split(/\n{2,}/).map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </section>

          <section className="backers" id="backers" aria-labelledby="backers-title">
            <h2 id="backers-title">
              Backers <span className="muted">({pledges.length})</span>
            </h2>
            {pledges.length ? (
              <ol className="backer-list" role="list">
                {pledges.map((pledge) => (
                  <li key={pledge.id} className="backer">
                    <Avatar name={pledge.backerName} size="s" />
                    <div>
                      <p className="backer__line">
                        <strong>{pledge.backerName}</strong> pledged{' '}
                        <strong>{formatMoney(pledge.amount)}</strong>
                      </p>
                      {pledge.message ? <p className="backer__message">{pledge.message}</p> : null}
                      <p className="muted backer__date">
                        <time dateTime={isoDate(pledge.createdAt)}>
                          {formatShortDate(pledge.createdAt)}
                        </time>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">No backers yet. Be the first!</p>
            )}
          </section>
        </div>

        <aside className="pledge-panel" aria-labelledby="pledge-title">
          <div className="pledge-panel__sticky card">
            <h2 id="pledge-title" className="visually-hidden">
              Funding and pledges
            </h2>
            <p className="pledge-panel__pct" data-funded={percent >= 100 || undefined}>
              {percent >= 100 ? `Funded! ${percent}%` : `${percent}% funded`}
            </p>
            <FundingBar raised={project.raised} goal={project.neededFunding} />
            <FundingFacts
              size="large"
              raised={project.raised}
              goal={project.neededFunding}
              backers={project.backers}
              deadline={project.deadline}
            />
            <p className="muted pledge-panel__deadline">
              {open ? 'Closes' : 'Closed'}{' '}
              <time dateTime={isoDate(project.deadline)}>{formatLongDate(project.deadline)}</time>
            </p>

            {!open ? (
              <p className="notice">This campaign has ended and isn’t taking new pledges.</p>
            ) : viewer?.isCreator ? (
              <div className="stack">
                <p className="notice">This is your project. Share the link to get backers!</p>
                <ConfirmDelete
                  action={`/project/${project.id}`}
                  title={project.name}
                  label="Delete project"
                />
              </div>
            ) : viewer ? (
              <Form method="post" className="form pledge-form" noValidate preventScrollReset>
                <ErrorSummary
                  errors={errors}
                  fieldIds={{ amount: 'field-amount', message: 'field-message' }}
                />
                <fieldset className="field">
                  <legend className="field__label">Choose an amount</legend>
                  <div className="amount-chips">
                    {PRESETS.map((value) => (
                      <label key={value} className="amount-chip">
                        <input
                          type="radio"
                          name="preset"
                          value={value}
                          checked={!custom && preset === String(value)}
                          onChange={() => {
                            setPreset(String(value));
                            setCustom('');
                          }}
                        />
                        <span>{formatMoney(value)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div className="field">
                  <label className="field__label" htmlFor="field-amount">
                    Or enter your own amount <span className="muted">(optional)</span>
                  </label>
                  <p className="field__hint" id="field-amount-hint">
                    Whole dollars, ${LIMITS.pledgeMin} to $
                    {LIMITS.pledgeMax.toLocaleString('en-AU')}.
                  </p>
                  <div className="money-input">
                    <span aria-hidden="true">$</span>
                    <input
                      id="field-amount"
                      name="amount"
                      className="input"
                      inputMode="numeric"
                      autoComplete="off"
                      value={custom}
                      onChange={(event) => setCustom(event.currentTarget.value)}
                      aria-invalid={errors && 'amount' in errors ? true : undefined}
                      aria-describedby={`field-amount-hint${errors && 'amount' in errors ? ' field-amount-error' : ''}`}
                    />
                  </div>
                  <FieldError
                    id="field-amount-error"
                    message={errors && 'amount' in errors ? errors.amount : undefined}
                  />
                </div>
                <Field
                  name="message"
                  label="Message to the creator"
                  required={false}
                  multiline="short"
                  maxLength={LIMITS.message}
                  errors={errors}
                />
                <SubmitButton pendingLabel="Pledging…" className="button button--block">
                  <HeartIcon />
                  Back this project
                </SubmitButton>
                <p className="field__hint">
                  Simulated pledge: nothing is charged. It shows on this page straight away.
                </p>
              </Form>
            ) : (
              <div className="stack">
                <Link
                  className="button button--block"
                  to={`/login?redirectTo=${encodeURIComponent(`/project/${project.id}`)}`}
                >
                  Log in to back this project
                </Link>
                <p className="field__hint">New here? Signing up takes 20 seconds.</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}
