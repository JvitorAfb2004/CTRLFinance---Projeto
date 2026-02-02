type PieSegment = {
  label: string;
  value: number;
  color: string;
};

type PieChartProps = {
  segments: PieSegment[];
  size?: number;
  strokeWidth?: number;
};

export const PieChart = ({
  segments,
  size = 120,
  strokeWidth = 16,
}: PieChartProps) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((acc, item) => acc + item.value, 0);

  let offset = 0;

  return (
    <svg height={size} viewBox={`0 0 ${size} ${size}`} width={size}>
      <circle
        cx={size / 2}
        cy={size / 2}
        fill="none"
        r={radius}
        stroke="hsl(var(--heroui-default-200))"
        strokeWidth={strokeWidth}
      />
      {total > 0
        ? segments.map((segment) => {
            const value = (segment.value / total) * circumference;
            const dasharray = `${value} ${circumference - value}`;
            const dashoffset = -offset;

            offset += value;

            return (
              <circle
                key={segment.label}
                cx={size / 2}
                cy={size / 2}
                fill="none"
                r={radius}
                stroke={segment.color}
                strokeDasharray={dasharray}
                strokeDashoffset={dashoffset}
                strokeLinecap="round"
                strokeWidth={strokeWidth}
              />
            );
          })
        : null}
    </svg>
  );
};
