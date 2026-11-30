import { hueFor, initials } from '~/lib/text';

export function Avatar({ name, size = 'm' }: { name: string; size?: 's' | 'm' | 'l' }) {
  return (
    <span
      className={`avatar avatar--${size}`}
      aria-hidden="true"
      style={{ '--hue': hueFor(name) } as React.CSSProperties}
    >
      {initials(name)}
    </span>
  );
}
