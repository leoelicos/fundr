import { Form, Link, NavLink } from 'react-router';
import type { SessionUser, Theme } from '~/lib/session.server';
import { LogoMark, PlusIcon } from './icons';
import { ThemeSwitch } from './ThemeSwitch';

export function SiteHeader({ user, theme }: { user: SessionUser | null; theme: Theme }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand" aria-label="Fundr home">
          <LogoMark className="brand__mark" />
          <span aria-hidden="true">
            fundr<span className="brand__dot">.</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <ul role="list">
            <li>
              <NavLink to="/" end className="nav-link">
                Discover
              </NavLink>
            </li>
            <li>
              <NavLink to="/profile" className="nav-link">
                {user ? 'My Fundr' : 'Profile'}
              </NavLink>
            </li>
            <li>
              {user ? (
                <Form method="post" action="/logout">
                  <button type="submit" className="nav-link">
                    Log out<span className="visually-hidden"> {user.name}</span>
                  </button>
                </Form>
              ) : (
                <NavLink to="/login" className="nav-link">
                  Log in
                </NavLink>
              )}
            </li>
          </ul>
        </nav>
        <div className="site-header__actions">
          <Link to="/profile#launch" className="button button--small launch-link">
            <PlusIcon />
            Start a project
          </Link>
          <ThemeSwitch theme={theme} />
        </div>
      </div>
    </header>
  );
}
