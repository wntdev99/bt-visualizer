import { useCallback, useEffect, useMemo } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  addEdge,
  BackgroundVariant,
  type NodeTypes,
  type OnConnect,
} from '@xyflow/react'
import BTNodeComponent, { type BTNodeData } from '../nodes/BTNodeComponent'
import { useEditorStore } from '../../stores/editor-store'
import { computeTreeLayout } from '../../lib/tree/layout'
import type { BehaviorTree } from '../../types/tree-model'
import type { NodeCategory } from '../../types/node-types'

const nodeTypes: NodeTypes = {
  btNode: BTNodeComponent,
}

function treeToFlow(tree: BehaviorTree, statusMap?: Record<string, string>): {
  nodes: Node[]
  edges: Edge[]
} {
  const layout = computeTreeLayout(tree)

  const nodes: Node[] = layout.nodes.map((ln) => {
    const btNode = tree.nodes[ln.id]
    if (!btNode) {
      return {
        id: ln.id,
        type: 'btNode',
        position: { x: ln.x, y: ln.y },
        data: {
          registrationName: 'Unknown',
          category: 'Action',
          ports: [],
          hasChildren: false,
          isRoot: true,
        } satisfies BTNodeData,
      }
    }
    const category = btNode.category
    const canHaveChildren = category === 'Control' || category === 'Decorator' || category === 'SubTree'
    return {
      id: ln.id,
      type: 'btNode',
      position: { x: ln.x, y: ln.y },
      data: {
        registrationName: btNode.registrationName,
        instanceName: btNode.instanceName,
        category: btNode.category,
        status: statusMap?.[ln.id] as BTNodeData['status'],
        ports: btNode.ports,
        hasChildren: canHaveChildren,
        isRoot: !btNode.parentUid,
      } satisfies BTNodeData,
    }
  })

  const edges: Edge[] = layout.edges.map((le) => ({
    id: le.id,
    source: le.source,
    target: le.target,
    type: 'smoothstep',
    style: { stroke: '#475569', strokeWidth: 2 },
    animated: statusMap?.[le.target] === 'RUNNING',
  }))

  return { nodes, edges }
}

interface TreeCanvasProps {
  tree: BehaviorTree
  statusMap?: Record<string, string>
  onNodeSelect?: (uid: string | null) => void
  onDrop?: (category: NodeCategory, registrationName: string, parentUid: string) => void
  readOnly?: boolean
}

export default function TreeCanvas({ tree, statusMap, onNodeSelect, onDrop, readOnly }: TreeCanvasProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => treeToFlow(tree, statusMap),
    [tree, statusMap],
  )

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges)

  useEffect(() => {
    const { nodes: newNodes, edges: newEdges } = treeToFlow(tree, statusMap)
    setNodes(newNodes)
    setEdges(newEdges)
  }, [tree, statusMap])

  const onConnect: OnConnect = useCallback(
    (params: Connection) => {
      if (readOnly) return
      setEdges((eds) => addEdge({ ...params, type: 'smoothstep', style: { stroke: '#475569', strokeWidth: 2 } }, eds))
    },
    [readOnly],
  )

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      onNodeSelect?.(node.id)
    },
    [onNodeSelect],
  )

  const onPaneClick = useCallback(() => {
    onNodeSelect?.(null)
  }, [onNodeSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      if (readOnly) return

      const data = e.dataTransfer.getData('application/bt-node')
      if (!data) return

      const { category, registrationName } = JSON.parse(data)
      // Find closest node to drop position for parent assignment
      // For simplicity, add to root node
      const rootUid = tree.rootNodeUid
      onDrop?.(category, registrationName, rootUid)
    },
    [tree, readOnly, onDrop],
  )

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={readOnly ? undefined : onNodesChange}
      onEdgesChange={readOnly ? undefined : onEdgesChange}
      onConnect={readOnly ? undefined : onConnect}
      onNodeClick={onNodeClick}
      onPaneClick={onPaneClick}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      minZoom={0.1}
      maxZoom={3}
      nodesDraggable={!readOnly}
      nodesConnectable={!readOnly}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#334155" />
      <Controls showInteractive={false} />
      <MiniMap
        nodeStrokeWidth={3}
        pannable
        zoomable
      />
    </ReactFlow>
  )
}
