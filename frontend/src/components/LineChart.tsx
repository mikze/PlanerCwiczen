export interface ChartPoint {
  label: string;
  value: number;
}

interface Props {
  /** Punkty posortowane rosnąco po dacie. */
  points: ChartPoint[];
  unit: string;
}

const W = 640;
const H = 240;
const PAD = 40;

/** Prosty wykres liniowy w SVG – bez zewnętrznych bibliotek. */
export function LineChart({ points, unit }: Props) {
  if (points.length < 2) {
    return <p className="muted">Potrzeba co najmniej 2 wpisów, żeby narysować wykres.</p>;
  }

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const x = (i: number) => PAD + (i * (W - 2 * PAD)) / (points.length - 1);
  const y = (v: number) => H - PAD - ((v - min) / span) * (H - 2 * PAD);

  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`)
    .join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Wykres progresu">
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} className="axis" />
      <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} className="axis" />
      <text x={PAD - 6} y={PAD + 4} textAnchor="end" className="tick">
        {max} {unit}
      </text>
      <text x={PAD - 6} y={H - PAD} textAnchor="end" className="tick">
        {min} {unit}
      </text>
      <text x={PAD} y={H - PAD + 18} className="tick">
        {points[0].label}
      </text>
      <text x={W - PAD} y={H - PAD + 18} textAnchor="end" className="tick">
        {points[points.length - 1].label}
      </text>
      <path d={path} fill="none" className="line" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.value)} r={4} className="dot">
          <title>{`${p.label}: ${p.value} ${unit}`}</title>
        </circle>
      ))}
    </svg>
  );
}
