export default function Stars({ value = 0, size = 'text-base' }) {
  const pct = (Math.max(0, Math.min(5, value)) / 5) * 100;
  return (
    <span
      role="img"
      aria-label={`${Number(value).toFixed(1)} out of 5`}
      className={`relative inline-block whitespace-nowrap leading-none ${size}`}
    >
      <span className="text-slate-300">★★★★★</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-orange-500" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  );
}