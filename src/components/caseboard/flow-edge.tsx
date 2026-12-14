"use client"

import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react"

export type FlowEdgeData = { status: "active" | "visited" | "unexplored"; label?: string }

/**
 * 분기 간선: 내 경로는 Soft Violet → Indigo 빛이 흐르고, 탐색했던 길은 은은한 실선, 미탐색은 연한 점선이 천천히 흐른다.
 * 수직선(source.x == target.x)은 bounding box 폭이 0이라 objectBoundingBox 그라데이션이 투명해지므로
 * gradientUnits="userSpaceOnUse" + 실제 좌표를 지정한다.
 */
export function FlowEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data }: EdgeProps) {
  const status = (data as FlowEdgeData | undefined)?.status ?? "unexplored"
  const [path] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition })
  const gid = `flow-grad-${id}`
  // 완전한 수평/수직에서도 그라데이션 벡터 길이가 0이 되지 않도록 최소 1px 보정
  const x2 = targetX === sourceX && targetY === sourceY ? targetX + 1 : targetX

  return (
    <>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={sourceX} y1={sourceY} x2={x2} y2={targetY}>
          <stop offset="0%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      {status === "active" ? (
        <>
          <BaseEdge id={`${id}-glow`} path={path} style={{ stroke: `url(#${gid})`, strokeWidth: 8, opacity: 0.18 }} />
          <BaseEdge id={id} path={path} style={{ stroke: `url(#${gid})`, strokeWidth: 3, strokeLinecap: "round" }} />
          <path d={path} fill="none" stroke="#fff" strokeOpacity={0.85} strokeWidth={2} strokeDasharray="4 28" strokeLinecap="round" className="sp-edge-flow" />
        </>
      ) : status === "visited" ? (
        <BaseEdge id={id} path={path} style={{ stroke: `url(#${gid})`, strokeWidth: 2, opacity: 0.55 }} />
      ) : (
        <path d={path} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={1.8} strokeDasharray="6 8" className="text-muted-foreground sp-edge-idle" />
      )}
    </>
  )
}
