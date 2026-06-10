import { PieChart, Pie, Cell, Tooltip } from 'recharts'

const COLORS = ['#0D9488', '#0F766E', '#14B8A6', '#5EEAD4', '#99F6E4', '#CCFBF1']

interface Props {
  allocation: { name: string; weight: number }[]
  size?: number
}

export function AllocationDonut({ allocation, size = 120 }: Props) {
  const data = allocation.map((a) => ({ name: a.name, value: Math.round(a.weight * 100) }))
  const cx = size / 2
  const cy = size / 2
  const outerR = size * 0.46
  const innerR = size * 0.3

  return (
    <PieChart width={size} height={size}>
      <Pie
        data={data}
        cx={cx}
        cy={cy}
        innerRadius={innerR}
        outerRadius={outerR}
        dataKey="value"
        paddingAngle={2}
        strokeWidth={0}
      >
        {data.map((_, i) => (
          <Cell key={i} fill={COLORS[i % COLORS.length]} />
        ))}
      </Pie>
      <Tooltip formatter={(v: unknown) => `${v}%`} />
    </PieChart>
  )
}
