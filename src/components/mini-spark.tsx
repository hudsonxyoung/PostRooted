const SPARK_WIDTH = 320;
const SPARK_HEIGHT = 56;
const SPARK_PAD_X = 4;
const SPARK_PAD_Y = 8;

export function MiniSpark({ values }: { values: number[] }) {
  if (values.length === 0) {
    return <div className="mt-2 h-14 overflow-hidden rounded-xl bg-[var(--paper)]" />;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const innerWidth = SPARK_WIDTH - SPARK_PAD_X * 2;
  const innerHeight = SPARK_HEIGHT - SPARK_PAD_Y * 2;
  const coords = values.map((value, index) => {
    const x = values.length === 1 ? SPARK_WIDTH / 2 : SPARK_PAD_X + (index / (values.length - 1)) * innerWidth;
    const y = SPARK_PAD_Y + (1 - (value - min) / span) * innerHeight;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = coords.join(" ");
  const area = `${SPARK_PAD_X},${SPARK_HEIGHT - SPARK_PAD_Y} ${line} ${SPARK_WIDTH - SPARK_PAD_X},${SPARK_HEIGHT - SPARK_PAD_Y}`;
  return (
    <div className="mt-2 h-14 overflow-hidden rounded-xl bg-[var(--paper)]">
      <svg viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`} width="100%" height={SPARK_HEIGHT} preserveAspectRatio="none" className="block h-14 w-full" aria-hidden="true">
        <polygon points={area} fill="#1f6b4a" opacity="0.12" />
        <polyline fill="none" stroke="#1f6b4a" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" points={line} />
      </svg>
    </div>
  );
}
