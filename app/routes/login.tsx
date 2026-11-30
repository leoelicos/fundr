import { data, Form, redirect, useNavigation } from 'react-router';
import type { Route } from './+types/login';
import { ErrorSummary, Field, PasswordField, SubmitButton } from '~/components/forms';
import { getDb, isDemoDatabase } from '~/lib/db.server';
import { pageMeta } from '~/lib/meta';
import { createUser, emailTaken, verifyLogin } from '~/lib/queries.server';
import { DEMO_PASSWORD, seedUsers } from '~/lib/seed-data';
import { redirectWithToast, userContext } from '~/lib/session.server';
import { safeRedirect } from '~/lib/text';
import { loginSchema, parseWith, signupSchema } from '~/lib/validation';

export const meta = () => pageMeta('Log in or sign up');

export function loader({ request, context }: Route.LoaderArgs) {
  const redirectTo = safeRedirect(new URL(request.url).searchParams.get('redirectTo'), '/profile');
  // If the user is already logged in, skip straight to where they were going.
  if (context.get(userContext)) throw redirect(redirectTo);
  return { redirectTo, demoUser: isDemoDatabase() ? (seedUsers[0]?.email ?? null) : null };
}

export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const intent = form.get('intent');
  const redirectTo = safeRedirect(form.get('redirectTo'), '/profile');
  const db = await getDb();

  if (intent === 'signup') {
    const parsed = parseWith(signupSchema, {
      name: form.get('name'),
      email: form.get('email'),
      password: form.get('password'),
    });
    if (!parsed.ok) return data({ intent, errors: parsed.errors }, { status: 400 });
    if (await emailTaken(db, parsed.data.email)) {
      return data(
        {
          intent,
          errors: { email: 'An account with that email already exists. Log in instead.' },
        },
        { status: 400 },
      );
    }
    const user = await createUser(db, parsed.data);
    return redirectWithToast(
      request,
      redirectTo,
      { kind: 'success', title: `Welcome, ${user.name}!`, message: 'Your account is ready.' },
      user.id,
    );
  }

  const parsed = parseWith(loginSchema, {
    email: form.get('email'),
    password: form.get('password'),
  });
  if (!parsed.ok) return data({ intent: 'login', errors: parsed.errors }, { status: 400 });
  const user = await verifyLogin(db, parsed.data.email, parsed.data.password);
  if (!user) {
    return data(
      { intent: 'login', errors: { form: 'Incorrect email or password, please try again.' } },
      { status: 400 },
    );
  }
  return redirectWithToast(
    request,
    redirectTo,
    {
      kind: 'success',
      title: `You are now logged in!`,
      message: `Welcome back, ${user.name}.`,
    },
    user.id,
  );
}

export default function Login({ loaderData, actionData }: Route.ComponentProps) {
  const { redirectTo, demoUser } = loaderData;
  const navigation = useNavigation();
  const loginErrors = actionData?.intent === 'login' ? actionData.errors : undefined;
  const signupErrors = actionData?.intent === 'signup' ? actionData.errors : undefined;
  const submitting = navigation.state !== 'idle';

  return (
    <div className="container">
      <header className="page-head">
        <h1>Log in or sign up</h1>
        <p>Browse freely. Log in to back projects and launch your own.</p>
      </header>
      <div className="two-up">
        <section className="card" aria-labelledby="login-title">
          <p className="card__kicker">Already a user?</p>
          <h2 id="login-title">Log in</h2>
          {demoUser ? (
            <p className="demo-hint">
              Demo account: <code>{demoUser}</code> with password <code>{DEMO_PASSWORD}</code>.
            </p>
          ) : null}
          <Form method="post" className="form" noValidate aria-busy={submitting || undefined}>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <ErrorSummary
              errors={loginErrors}
              fieldIds={{ email: 'login-email', password: 'login-password' }}
            />
            <Field
              id="login-email"
              name="email"
              type="email"
              label="Email"
              autoComplete="username"
              spellCheck={false}
              errors={loginErrors}
            />
            <PasswordField
              id="login-password"
              name="password"
              label="Password"
              autoComplete="current-password"
              errors={loginErrors}
            />
            <SubmitButton intent="login" pendingLabel="Logging in…">
              Log in
            </SubmitButton>
          </Form>
        </section>

        <section className="card" aria-labelledby="signup-title">
          <p className="card__kicker">New to Fundr?</p>
          <h2 id="signup-title">Sign up</h2>
          <Form method="post" className="form" noValidate>
            <input type="hidden" name="redirectTo" value={redirectTo} />
            <ErrorSummary
              errors={signupErrors}
              fieldIds={{ name: 'signup-name', email: 'signup-email', password: 'signup-password' }}
            />
            <Field
              id="signup-name"
              name="name"
              label="Your name"
              hint="Shown on projects you launch and back."
              autoComplete="name"
              errors={signupErrors}
            />
            <Field
              id="signup-email"
              name="email"
              type="email"
              label="Your email"
              autoComplete="email"
              spellCheck={false}
              errors={signupErrors}
            />
            <PasswordField
              id="signup-password"
              name="password"
              label="New password"
              hint="At least 8 characters. A short phrase is easier to remember."
              autoComplete="new-password"
              errors={signupErrors}
            />
            <SubmitButton intent="signup" pendingLabel="Creating account…">
              Sign up
            </SubmitButton>
          </Form>
        </section>
      </div>
    </div>
  );
}
