import type { ReactNode } from 'react'
import { ResponsiveSunburst } from '@nivo/sunburst'
import type { TreemapNode } from '../types/repo'

interface SunburstChartProps {
  chartKey: string
  data: TreemapNode
  margin: { top: number; right: number; bottom: number; left: number }
  theme: Record<string, unknown>
  resolveColor: (nodeData: Omit<TreemapNode, 'children'>, isLeaf: boolean) => string
  onNodeClick: (node: { isLeaf?: boolean; data: Omit<TreemapNode, 'children'> }) => void
  renderTooltip: (
    d: Omit<TreemapNode, 'children'>,
    value: number,
    isLeaf: boolean,
  ) => ReactNode
}

export default function SunburstChart({
  chartKey,
  data,
  margin,
  theme,
  resolveColor,
  onNodeClick,
  renderTooltip,
}: SunburstChartProps) {
  return (
    <ResponsiveSunburst<TreemapNode>
      key={chartKey}
      data={data}
      id="name"
      value="value"
      margin={margin}
      cornerRadius={3}
      borderWidth={1.5}
      borderColor="#09090B"
      colors={(node) => {
        const d = node.data as Omit<TreemapNode, 'children'>
        const isLeaf = d.sizeBytes !== undefined
        if (!isLeaf) {
          const shades = ['#18181B', '#202026', '#27272E', '#2F2F38']
          return shades[Math.min(shades.length - 1, node.depth)]
        }
        return resolveColor(d, true)
      }}
      inheritColorFromParent={false}
      enableArcLabels={false}
      animate={true}
      motionConfig="stiff"
      isInteractive={true}
      theme={theme}
      onClick={(node) => {
        const d = node.data as Omit<TreemapNode, 'children'>
        onNodeClick({
          isLeaf: d.sizeBytes !== undefined,
          data: d,
        })
      }}
      tooltip={(node) => {
        const d = node.data as Omit<TreemapNode, 'children'>
        return renderTooltip(d, node.value ?? 0, d.sizeBytes !== undefined)
      }}
    />
  )
}
