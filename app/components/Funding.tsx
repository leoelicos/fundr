import { formatMoney, percentFunded, plural, timeLeftLabel } from '~/lib/text';
import { ClockIcon, UsersIcon } from './icons';

/**
 * Progress bar plus the numbers it represents. The bar is decorative
 * (aria-hidden); the same facts are always present as text, so nothing relies
 * on colour or shape alone.
 */
export function FundingBar({ raised, goal }: { raised: number; goal: number }) {
  const percent = percentFunded(raised, goal);
  return (
    <div
      className="funding-bar"
      data-funded={percent >= 100 || undefined}
      aria-hidden="true"
      style={{ '--pct': `${Math.min(percent, 100)}%` } as React.CSSProperties}
    >
      <span />
    </div>
  );
}

export function FundingFacts({
  raised,
  goal,
  backers,
  deadline,
  size = 'compact',
}: {
  raised: number;
  goal: number;
  backers: number;
  deadline: Date | string;
  size?: 'compact' | 'large';
}) {
  const percent = percentFunded(raised, goal);
  return (
    <dl className={`funding-facts funding-facts--${size}`}>
      <div className="funding-facts__raised">
        <dt>Pledged</dt>
        <dd>
          <strong>{formatMoney(raised)}</strong>
          <span className="muted"> of {formatMoney(goal)}</span>
        </dd>
      </div>
      <div className="funding-facts__pct" data-funded={percent >= 100 || undefined}>
        <dt>Progress</dt>
        <dd>{percent}% funded</dd>
      </div>
      <div>
        <dt>
          <UsersIcon />
          <span className="visually-hidden">Backers</span>
        </dt>
        <dd>{plural(backers, 'backer')}</dd>
      </div>
      <div>
        <dt>
          <ClockIcon />
          <span className="visually-hidden">Time left</span>
        </dt>
        <dd>{timeLeftLabel(deadline)}</dd>
      </div>
    </dl>
  );
}
