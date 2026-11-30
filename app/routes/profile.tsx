import { data, Form, Link } from 'react-router';
import type { Route } from './+types/profile';
import { Avatar } from '~/components/Avatar';
import { ConfirmDelete } from '~/components/ConfirmDelete';
import { ErrorSummary, Field, FieldError, SubmitButton } from '~/components/forms';
import { FundingBar } from '~/components/Funding';
import { PlusIcon } from '~/components/icons';
import { CATEGORIES } from '~/lib/categories';
import { getDb } from '~/lib/db.server';
import { pageMeta } from '~/lib/meta';
import { createProject, getProfile } from '~/lib/queries.server';
import { redirectWithToast, requireUser, userContext } from '~/lib/session.server';
import {
  categoryLabel,
  formatCompactMoney,
  formatMoney,
  formatShortDate,
  isoDate,
  percentFunded,
  plural,
  timeLeftLabel,
} from '~/lib/text';
import { formToObject, LIMITS, parseWith, projectSchema } from '~/lib/validation';

const DURATIONS = [7, 14, 30, 45, 60, 90] as const;

export const meta = () => pageMeta('My Fundr');

export async function loader({ request, context }: Route.LoaderArgs) {
  const user = requireUser(context.get(userContext), request);
  const profile = await getProfile(await getDb(), user.id);
  return { user, ...profile };
}

export async function action({ request, context }: Route.ActionArgs) {
  const user = requireUser(context.get(userContext), request);
  const form = await request.formData();
  const values = formToObject(form);
  const parsed = parseWith(projectSchema, values);
  if (!parsed.ok) {
    return data(
      {
        errors: parsed.errors,
        values: Object.fromEntries(
          Object.entries(values).map(([key, value]) => [key, String(value)]),
        ) as Record<string, string>,
      },
      { status: 400 },
    );
  }
  const project = await createProject(await getDb(), user.id, parsed.data);
  return redirectWithToast(request, `/project/${project.id}`, {
    kind: 'success',
    title: 'Your project is live!',
    message: 'Share the link and watch the pledges roll in.',
    celebrate: true,
  });
}

function selectProps(name: string, errors: Partial<Record<string, string>> | undefined) {
  const invalid = Boolean(errors?.[name]);
  return {
    id: `field-${name}`,
    name,
    className: 'input',
    'aria-invalid': invalid || undefined,
    'aria-describedby': invalid ? `field-${name}-error` : undefined,
  };
}

export default function Profile({ loaderData, actionData }: Route.ComponentProps) {
  const { user, projects, backed, stats } = loaderData;
  const errors = actionData?.errors;
  const values = actionData?.values;

  return (
    <div className="container">
      <header className="page-head profile-head">
        <Avatar name={user.name} size="l" />
        <div>
          <p className="eyebrow">My Fundr</p>
          <h1>Hi, {user.name}</h1>
          <p>Launch a project, track your campaigns and see everything you’ve backed.</p>
        </div>
      </header>

      <dl className="stats">
        <div className="stat">
          <dt>Projects launched</dt>
          <dd>{stats.launched}</dd>
        </div>
        <div className="stat">
          <dt>Pledged to you</dt>
          <dd>{formatCompactMoney(stats.raisedForYou)}</dd>
        </div>
        <div className="stat">
          <dt>Projects backed</dt>
          <dd>{stats.backedCount}</dd>
        </div>
        <div className="stat">
          <dt>You’ve pledged</dt>
          <dd>{formatCompactMoney(stats.backedTotal)}</dd>
        </div>
      </dl>

      <div className="profile-grid">
        <section className="card launch" id="launch" aria-labelledby="launch-title">
          <p className="card__kicker">Got an idea?</p>
          <h2 id="launch-title">Start a project</h2>
          <Form method="post" className="form" noValidate>
            <ErrorSummary errors={errors} />
            <Field
              name="name"
              label="Project name"
              maxLength={LIMITS.projectName}
              defaultValue={values?.name}
              errors={errors}
            />
            <Field
              name="tagline"
              label="Tagline"
              hint="One sentence that makes people want to click."
              maxLength={LIMITS.tagline}
              defaultValue={values?.tagline}
              errors={errors}
            />
            <Field
              name="description"
              label="Description"
              hint="What you’ll make, why it matters and what the money pays for. Blank lines start new paragraphs."
              multiline="long"
              maxLength={LIMITS.description}
              defaultValue={values?.description}
              errors={errors}
            />
            <div className="form-row">
              <div className="field">
                <label className="field__label" htmlFor="field-category">
                  Category
                </label>
                <select {...selectProps('category', errors)} defaultValue={values?.category ?? ''}>
                  <option value="" disabled>
                    Choose…
                  </option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {categoryLabel(c)}
                    </option>
                  ))}
                </select>
                <FieldError id="field-category-error" message={errors?.category} />
              </div>
              <div className="field">
                <label className="field__label" htmlFor="field-durationDays">
                  Campaign length
                </label>
                <select
                  {...selectProps('durationDays', errors)}
                  defaultValue={values?.durationDays ?? '30'}
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d} days
                    </option>
                  ))}
                </select>
                <FieldError id="field-durationDays-error" message={errors?.durationDays} />
              </div>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="field-neededFunding">
                Funding goal
              </label>
              <p className="field__hint" id="field-neededFunding-hint">
                Whole dollars, ${LIMITS.goalMin} to ${LIMITS.goalMax.toLocaleString('en-AU')}.
              </p>
              <div className="money-input">
                <span aria-hidden="true">$</span>
                <input
                  id="field-neededFunding"
                  name="neededFunding"
                  className="input"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  defaultValue={values?.neededFunding ?? ''}
                  aria-invalid={errors?.neededFunding ? true : undefined}
                  aria-describedby={`field-neededFunding-hint${errors?.neededFunding ? ' field-neededFunding-error' : ''}`}
                />
              </div>
              <FieldError id="field-neededFunding-error" message={errors?.neededFunding} />
            </div>
            <SubmitButton pendingLabel="Launching…">
              <PlusIcon />
              Launch project
            </SubmitButton>
          </Form>
        </section>

        <div className="profile-lists">
          <section aria-labelledby="mine-title">
            <h2 id="mine-title" className="section-title">
              Your projects
            </h2>
            {projects.length ? (
              <ul className="my-projects" role="list">
                {projects.map((project) => (
                  <li key={project.id} className="my-project">
                    <div className="my-project__info">
                      <h3>
                        <Link to={`/project/${project.id}`}>{project.name}</Link>
                      </h3>
                      <p className="muted">
                        {formatMoney(project.raised)} of {formatMoney(project.neededFunding)} ·{' '}
                        {percentFunded(project.raised, project.neededFunding)}% ·{' '}
                        {plural(project.backers, 'backer')} · {timeLeftLabel(project.deadline)}
                      </p>
                      <FundingBar raised={project.raised} goal={project.neededFunding} />
                    </div>
                    <ConfirmDelete action={`/project/${project.id}`} title={project.name} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty empty--small">
                You haven’t launched anything yet. Your first project is one form away.
              </p>
            )}
          </section>

          <section aria-labelledby="backed-title">
            <h2 id="backed-title" className="section-title">
              Projects you’ve backed
            </h2>
            {backed.length ? (
              <ul className="backed-list" role="list">
                {backed.map((pledge) => (
                  <li key={pledge.id}>
                    <Link to={`/project/${pledge.projectId}`}>{pledge.projectName}</Link>
                    <span>
                      <strong>{formatMoney(pledge.amount)}</strong>{' '}
                      <span className="muted">
                        on{' '}
                        <time dateTime={isoDate(pledge.createdAt)}>
                          {formatShortDate(pledge.createdAt)}
                        </time>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty empty--small">
                No pledges yet. <Link to="/">Find something to back</Link>.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
