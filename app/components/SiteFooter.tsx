import { Link } from 'react-router';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>
          <strong>Fundr</strong> is a crowdfunding playground. Pledges are simulated: no card is
          charged and no real money changes hands.
          <br />
          Built in 2022 at bootcamp, rebuilt in 2026. © Leo Wong. MIT licensed.
        </p>
        <nav aria-label="Footer">
          <ul role="list">
            <li>
              <Link to="/accessibility">Accessibility</Link>
            </li>
            <li>
              <a href="https://github.com/leoelicos/fundr">Source on GitHub</a>
            </li>
            <li>
              <Link to="/api/projects" reloadDocument>
                JSON API
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
