import { Link } from 'react-router-dom';

/** The six tools as a honeycomb: pointy-top hexagons, 290 x 334 each, packed
 * in offset rows. Each one links to its widget on /widgets. */
const HEXES = [
  { id: 'bundle', x: 0, y: 0, lines: ['Bundle', 'Discounts'] },
  { id: 'bogo', x: 300, y: 0, lines: ['Buy One', 'Get One'] },
  { id: 'volume', x: 150, y: 258, lines: ['Volume', 'Discounts'] },
  { id: 'mixmatch', x: 450, y: 258, lines: ['Mix &', 'Match'] },
  { id: 'announcement', x: 0, y: 516, lines: ['Announcement', 'Bar'] },
  { id: 'inactive', x: 300, y: 516, lines: ['Inactive Tab', 'Message'] },
];

export function Honeycomb({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 740 850" className={className}>
      {HEXES.map(({ id, x, y, lines }) => (
        <Link key={id} to={`/widgets#${id}`} aria-label={lines.join(' ')} className="group">
          <g transform={`translate(${x} ${y})`}>
            <path
              d="M145 0 290 83.5v167L145 334 0 250.5v-167Z"
              className="fill-ink transition-colors group-hover:fill-accent"
            />
            <text textAnchor="middle" className="fill-cream font-display text-[32px] font-bold">
              <tspan x="145" y="160">
                {lines[0]}
              </tspan>
              <tspan x="145" y="198">
                {lines[1]}
              </tspan>
            </text>
          </g>
        </Link>
      ))}
    </svg>
  );
}
