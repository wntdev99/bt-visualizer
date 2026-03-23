import { create } from 'zustand'
import { temporal } from 'zundo'
import type { BTNode, BehaviorTree, BTProject, TreeNodesModel } from '../types/tree-model'
import type { NodeCategory } from '../types/node-types'

let nextUid = 1
export function generateUid(): string {
  return `node_${nextUid++}`
}

interface EditorState {
  project: BTProject
  activeTreeId: string | null
  selectedNodeUid: string | null
  xmlSyncLock: 'canvas' | 'xml' | null

  // Actions
  setActiveTree: (treeId: string) => void
  selectNode: (uid: string | null) => void
  setXmlSyncLock: (lock: 'canvas' | 'xml' | null) => void

  addTree: (id: string) => void
  removeTree: (id: string) => void

  addNode: (treeId: string, node: BTNode, parentUid?: string) => void
  removeNode: (treeId: string, nodeUid: string) => void
  updateNode: (treeId: string, nodeUid: string, updates: Partial<BTNode>) => void
  moveNode: (treeId: string, nodeUid: string, newParentUid: string, index: number) => void

  loadProject: (project: BTProject) => void
  loadTreeFromXml: (treeId: string, tree: BehaviorTree) => void

  updateNodesModel: (model: TreeNodesModel) => void
}

const emptyProject: BTProject = {
  trees: {},
  nodesModel: { nodeModels: {} },
  includes: [],
}

export const useEditorStore = create<EditorState>()(
  temporal(
    (set, get) => ({
      project: { ...emptyProject },
      activeTreeId: null,
      selectedNodeUid: null,
      xmlSyncLock: null,

      setActiveTree: (treeId) => set({ activeTreeId: treeId }),
      selectNode: (uid) => set({ selectedNodeUid: uid }),
      setXmlSyncLock: (lock) => set({ xmlSyncLock: lock }),

      addTree: (id) => set((state) => {
        const rootUid = generateUid()
        const rootNode: BTNode = {
          uid: rootUid,
          registrationName: 'Sequence',
          category: 'Control' as NodeCategory,
          ports: [],
          children: [],
        }
        const tree: BehaviorTree = {
          id,
          nodes: { [rootUid]: rootNode },
          rootNodeUid: rootUid,
        }
        return {
          project: {
            ...state.project,
            trees: { ...state.project.trees, [id]: tree },
            mainTreeId: state.project.mainTreeId ?? id,
          },
          activeTreeId: id,
        }
      }),

      removeTree: (id) => set((state) => {
        const { [id]: _, ...rest } = state.project.trees
        return {
          project: { ...state.project, trees: rest },
          activeTreeId: state.activeTreeId === id ? null : state.activeTreeId,
        }
      }),

      addNode: (treeId, node, parentUid) => set((state) => {
        const tree = state.project.trees[treeId]
        if (!tree) return state

        const newNodes = { ...tree.nodes, [node.uid]: node }
        if (parentUid && newNodes[parentUid]) {
          newNodes[parentUid] = {
            ...newNodes[parentUid],
            children: [...newNodes[parentUid].children, node.uid],
          }
          newNodes[node.uid] = { ...node, parentUid }
        }

        return {
          project: {
            ...state.project,
            trees: {
              ...state.project.trees,
              [treeId]: { ...tree, nodes: newNodes },
            },
          },
        }
      }),

      removeNode: (treeId, nodeUid) => set((state) => {
        const tree = state.project.trees[treeId]
        if (!tree) return state

        // Collect all descendants
        const toRemove = new Set<string>()
        const collect = (uid: string) => {
          toRemove.add(uid)
          tree.nodes[uid]?.children.forEach(collect)
        }
        collect(nodeUid)

        const newNodes = { ...tree.nodes }
        toRemove.forEach((uid) => delete newNodes[uid])

        // Remove from parent's children
        const parent = tree.nodes[nodeUid]?.parentUid
        if (parent && newNodes[parent]) {
          newNodes[parent] = {
            ...newNodes[parent],
            children: newNodes[parent].children.filter((c) => c !== nodeUid),
          }
        }

        return {
          project: {
            ...state.project,
            trees: {
              ...state.project.trees,
              [treeId]: { ...tree, nodes: newNodes },
            },
          },
          selectedNodeUid: toRemove.has(state.selectedNodeUid ?? '') ? null : state.selectedNodeUid,
        }
      }),

      updateNode: (treeId, nodeUid, updates) => set((state) => {
        const tree = state.project.trees[treeId]
        if (!tree || !tree.nodes[nodeUid]) return state

        return {
          project: {
            ...state.project,
            trees: {
              ...state.project.trees,
              [treeId]: {
                ...tree,
                nodes: {
                  ...tree.nodes,
                  [nodeUid]: { ...tree.nodes[nodeUid], ...updates },
                },
              },
            },
          },
        }
      }),

      moveNode: (treeId, nodeUid, newParentUid, index) => set((state) => {
        const tree = state.project.trees[treeId]
        if (!tree) return state

        const node = tree.nodes[nodeUid]
        if (!node) return state

        const newNodes = { ...tree.nodes }

        // Remove from old parent
        if (node.parentUid && newNodes[node.parentUid]) {
          newNodes[node.parentUid] = {
            ...newNodes[node.parentUid],
            children: newNodes[node.parentUid].children.filter((c) => c !== nodeUid),
          }
        }

        // Add to new parent
        if (newNodes[newParentUid]) {
          const children = [...newNodes[newParentUid].children]
          children.splice(index, 0, nodeUid)
          newNodes[newParentUid] = { ...newNodes[newParentUid], children }
        }

        newNodes[nodeUid] = { ...node, parentUid: newParentUid }

        return {
          project: {
            ...state.project,
            trees: {
              ...state.project.trees,
              [treeId]: { ...tree, nodes: newNodes },
            },
          },
        }
      }),

      loadProject: (project) => set({
        project,
        activeTreeId: project.mainTreeId ?? Object.keys(project.trees)[0] ?? null,
        selectedNodeUid: null,
      }),

      loadTreeFromXml: (treeId, tree) => set((state) => ({
        project: {
          ...state.project,
          trees: { ...state.project.trees, [treeId]: tree },
        },
      })),

      updateNodesModel: (model) => set((state) => ({
        project: { ...state.project, nodesModel: model },
      })),
    }),
    { limit: 50 },
  ),
)
