/** Round accent badge with an eight-point burst, used as a decorative mark. */
export function StarBadge({ className = "" }: { className?: string }) {
  const points = 8;
  const outer = 46;
  const inner = 22;
  const d = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    return `${(85 + r * Math.cos(a)).toFixed(2)},${(85 + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 170 170" aria-hidden className={className}>
      <circle cx="85" cy="85" r="85" className="fill-jh-accent" />
      <polygon
        points={d}
        fill="#fffffe"
        strokeLinejoin="round"
        stroke="#fffffe"
        strokeWidth="8"
      />
    </svg>
  );
}
