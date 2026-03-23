/**
 * Tree auto-layout using dagre (top-down hierarchy).
 */
import dagre from 'dagre'
import type { BehaviorTree } from '../../types/tree-model'

export interface LayoutNode {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutEdge {
  id: string
  source: string
  target: string
}

const NODE_WIDTH = 200
const NODE_HEIGHT = 60
const RANK_SEP = 80
const NODE_SEP = 30

export function computeTreeLayout(tree: BehaviorTree): {
  nodes: LayoutNode[]
  edges: LayoutEdge[]
} {
  const g = new dagre.graphlib.Graph()
  g.setGraph({
    rankdir: 'TB',
    ranksep: RANK_SEP,
    nodesep: NODE_SEP,
    marginx: 20,
    marginy: 20,
  })
  g.setDefaultEdgeLabel(() => ({}))

  // Add nodes
  for (const node of Object.values(tree.nodes)) {
    g.setNode(node.uid, { width: NODE_WIDTH, height: NODE_HEIGHT })
  }

  // Add edges
  for (const node of Object.values(tree.nodes)) {
    for (const childUid of node.children) {
      g.setEdge(node.uid, childUid)
    }
  }

  dagre.layout(g)

  const layoutNodes: LayoutNode[] = []
  for (const nodeId of g.nodes()) {
    const n = g.node(nodeId)
    if (n) {
      layoutNodes.push({
        id: nodeId,
        x: n.x - NODE_WIDTH / 2,
        y: n.y - NODE_HEIGHT / 2,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
      })
    }
  }

  const layoutEdges: LayoutEdge[] = []
  for (const e of g.edges()) {
    layoutEdges.push({
      id: `${e.v}->${e.w}`,
      source: e.v,
      target: e.w,
    })
  }

  return { nodes: layoutNodes, edges: layoutEdges }
}
