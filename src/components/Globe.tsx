// FraudGraph Intelligence — Globe (Earth) component.
// Graphite + vibrant red + soft beige Bauhaus aesthetic.
// SVG earth with graticule lines, stylised continents and orbiting
// network nodes — the brand motif for the loading screen & sign-in page.
import { useId } from "react";

interface GlobeProps {
  size?: number;
  spinning?: boolean;
  className?: string;
}

export function Globe({ size = 200, spinning = true, className = "" }: GlobeProps) {
  const id = useId().replace(/:/g, "");
  const r = size / 2;
  const cx = r;
  const cy = r;

  // Build graticule lines relative to the sphere center.
  const vLines = [];
  for (let i = -3; i <= 3; i++) {
    const frac = (i + 3) / 6; // 0..1
    const x = cx - r + r * 2 * frac;
    const dx = x - cx;
    const half = Math.sqrt(Math.max(0, r * r - dx * dx));
    vLines.push(<line key={`v${i}`} x1={x} y1={cy - half} x2={x} y2={cy + half} />);
  }
  const hEllipses = [];
  for (let i = 1; i <= 3; i++) {
    const ry = (r * 2) * (i / 4);
    const rx = r * Math.sqrt(Math.max(0, 0.6 + 0.4 * Math.cos((i / 4) * Math.PI)));
    hEllipses.push(<ellipse key={`h${i}`} cx={cx} cy={cy} rx={rx} ry={ry} />);
  }

  // Stylised continent paths in absolute coordinates (centered on globe).
  const CONTINENTS = [
    // Africa/Europe
    `M ${cx - 8},${cy - 18} Q ${cx + 6},${cy - 28} ${cx + 20},${cy - 14} Q ${cx + 26},${cy + 6} ${cx + 14},${cy + 22} Q ${cx - 2},${cy + 30} ${cx - 14},${cy + 18} Q ${cx - 18},${cy - 2} ${cx - 8},${cy - 18} Z`,
    // Asia
    `M ${cx + 18},${cy - 22} Q ${cx + 40},${cy - 30} ${cx + 60},${cy - 14} Q ${cx + 70},${cy + 8} ${cx + 54},${cy + 24} Q ${cx + 30},${cy + 30} ${cx + 22},${cy + 8} Q ${cx + 16},${cy - 12} ${cx + 18},${cy - 22} Z`,
    // Americas
    `M ${cx - 56},${cy - 4} Q ${cx - 64},${cy - 18} ${cx - 52},${cy - 30} Q ${cx - 40},${cy - 38} ${cx - 34},${cy - 10} Q ${cx - 30},${cy + 26} ${cx - 46},${cy + 38} Q ${cx - 56},${cy + 28} ${cx - 56},${cy - 4} Z`,
    // Australia
    `M ${cx + 44},${cy + 30} Q ${cx + 58},${cy + 26} ${cx + 64},${cy + 34} Q ${cx + 60},${cy + 46} ${cx + 48},${cy + 44} Q ${cx + 42},${cy + 38} ${cx + 44},${cy + 30} Z`,
  ];

  return (
    <svg
      className={`fg-globe ${spinning ? "fg-globe-spin" : ""} ${className}`}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="FraudGraph earth network"
    >
      <defs>
        <radialGradient id={`${id}-sphere`} cx="36%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#fcf8f0" />
          <stop offset="55%" stopColor="#ece0c9" />
          <stop offset="100%" stopColor="#c4ad8e" />
        </radialGradient>
        <linearGradient id={`${id}-grid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e63946" />
          <stop offset="100%" stopColor="#1a1a1a" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <circle cx={cx} cy={cy} r={r - 3} />
        </clipPath>
      </defs>

      {/* orbit rings */}
      <ellipse cx={cx} cy={cy} rx={r + 18} ry={r + 18} fill="none" stroke="#1a1a1a" strokeWidth={1} opacity={0.22} strokeDasharray="3 6" />
      <circle cx={cx} cy={cy} r={r + 9} fill="none" stroke="#e63946" strokeWidth={1.2} opacity={0.3} />

      {/* sphere */}
      <circle cx={cx} cy={cy} r={r - 3} fill={`url(#${id}-sphere)`} stroke="#1a1a1a" strokeWidth={3} />

      {/* clipped interior: graticule + continents + nodes */}
      <g clipPath={`url(#${id}-clip)`}>
        <g stroke={`url(#${id}-grid)`} strokeWidth={1.1} fill="none" opacity={0.6}>
          {vLines}
          {hEllipses}
        </g>
        <g fill="#1a1a1a" opacity={0.82}>
          {CONTINENTS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {/* red fraud-node dots on the earth */}
        <g fill="#e63946">
          <circle cx={cx - r * 0.5} cy={cy - r * 0.08} r={size * 0.018} />
          <circle cx={cx + r * 0.22} cy={cy + r * 0.32} r={size * 0.016} />
          <circle cx={cx - r * 0.12} cy={cy + r * 0.46} r={size * 0.018} />
          <circle cx={cx + r * 0.42} cy={cy - r * 0.36} r={size * 0.015} />
          <circle cx={cx + r * 0.0} cy={cy - r * 0.5} r={size * 0.014} />
        </g>
      </g>

      {/* orbiting network nodes */}
      <g className="fg-globe-orbit">
        <circle cx={cx} cy={cy - r - 18} r={size * 0.022} fill="#e63946" />
        <circle cx={cx + r + 18} cy={cy} r={size * 0.017} fill="#1a1a1a" />
        <circle cx={cx} cy={cy + r + 18} r={size * 0.022} fill="#e63946" />
        <circle cx={cx - r - 18} cy={cy} r={size * 0.017} fill="#1a1a1a" />
      </g>
    </svg>
  );
}
