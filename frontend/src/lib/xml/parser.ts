/**
 * BTCPP v4 XML Parser - converts XML string to internal tree model.
 */
import type { BTNode, BehaviorTree, BTProject, TreeNodesModel } from '../../types/tree-model'
import type { NodeCategory, PortDefinition } from '../../types/node-types'

const CONTROL_NODES = new Set([
  'Sequence', 'ReactiveSequence', 'SequenceWithMemory',
  'Selector', 'Fallback', 'ReactiveFallback', 'FallbackWithMemory',
  'Parallel', 'ParallelAll',
  'IfThenElse', 'WhileDoElse',
  'Switch2', 'Switch3', 'Switch4', 'Switch5', 'Switch6',
])

const DECORATOR_NODES = new Set([
  'Inverter', 'ForceSuccess', 'ForceFailure',
  'Repeat', 'RetryUntilSuccessful',
  'KeepRunningUntilFailure', 'RunOnce',
  'Delay', 'Timeout',
])

const CONDITION_NODES = new Set(['ScriptCondition'])

let uidCounter = 0
function nextUid(): string {
  return `n_${uidCounter++}`
}

export function resetParserUidCounter(start = 0) {
  uidCounter = start
}

function inferCategory(tag: string, childCount: number): NodeCategory {
  if (CONTROL_NODES.has(tag) || tag === 'Control') return 'Control'
  if (DECORATOR_NODES.has(tag) || tag === 'Decorator') return 'Decorator'
  if (CONDITION_NODES.has(tag) || tag === 'Condition') return 'Condition'
  if (tag === 'SubTree' || tag === 'SubTreePlus') return 'SubTree'
  if (tag === 'Action') return 'Action'
  // Explicit category tags
  if (tag === 'Action') return 'Action'
  // Heuristic: elements with children are likely control/decorator
  if (childCount > 1) return 'Control'
  if (childCount === 1) return 'Decorator'
  return 'Action'
}

function parseNode(
  elem: Element,
  parentUid: string | undefined,
  nodes: Record<string, BTNode>,
  customModels: Record<string, NodeCategory>,
): string {
  const uid = nextUid()
  const tag = elem.tagName

  // For "explicit" syntax: <Action ID="MyAction" ...>
  const explicitId = elem.getAttribute('ID')
  const registrationName = explicitId || tag
  const instanceName = elem.getAttribute('name') || undefined

  // Extract ports (attributes except ID, name)
  const skipAttrs = new Set(['ID', 'name'])
  const ports: { name: string; value: string }[] = []
  for (const attr of Array.from(elem.attributes)) {
    if (!skipAttrs.has(attr.name)) {
      ports.push({ name: attr.name, value: attr.value })
    }
  }

  // Parse children
  const childElements = Array.from(elem.children)
  const children: string[] = []
  for (const child of childElements) {
    const childUid = parseNode(child, uid, nodes, customModels)
    children.push(childUid)
  }

  // Determine category
  let category: NodeCategory
  if (customModels[registrationName]) {
    category = customModels[registrationName]
  } else {
    category = inferCategory(
      explicitId ? tag : registrationName,
      childElements.length,
    )
  }

  nodes[uid] = {
    uid,
    registrationName,
    instanceName,
    category,
    ports,
    children,
    parentUid,
  }

  return uid
}

export function parseXmlToProject(xmlStr: string): BTProject {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlStr, 'text/xml')

  const parseError = doc.querySelector('parsererror')
  if (parseError) {
    throw new Error(`XML parse error: ${parseError.textContent}`)
  }

  const root = doc.documentElement
  if (root.tagName !== 'root') {
    throw new Error(`Expected <root> element, got <${root.tagName}>`)
  }

  // Parse TreeNodesModel
  const nodesModel: TreeNodesModel = { nodeModels: {} }
  const customModels: Record<string, NodeCategory> = {}
  const modelElem = root.querySelector('TreeNodesModel')
  if (modelElem) {
    for (const child of Array.from(modelElem.children)) {
      const nodeId = child.getAttribute('ID') || child.tagName
      const ports: PortDefinition[] = []

      for (const portElem of Array.from(child.children)) {
        const portTag = portElem.tagName
        let direction: 'input' | 'output' | 'inout' = 'inout'
        if (portTag.includes('input')) direction = 'input'
        else if (portTag.includes('output')) direction = 'output'

        ports.push({
          name: portElem.getAttribute('name') || '',
          direction,
          type: portElem.getAttribute('type') || undefined,
          defaultValue: portElem.getAttribute('default') || undefined,
          description: portElem.textContent || undefined,
        })
      }

      const category = inferCategory(child.tagName, 0)
      nodesModel.nodeModels[nodeId] = { category, ports }
      customModels[nodeId] = category
    }
  }

  // Parse BehaviorTrees
  const trees: Record<string, BehaviorTree> = {}
  const btElements = root.querySelectorAll('BehaviorTree')

  resetParserUidCounter(0)

  for (const btElem of Array.from(btElements)) {
    const treeId = btElem.getAttribute('ID') || 'unnamed'
    const nodes: Record<string, BTNode> = {}

    const firstChild = btElem.children[0]
    if (firstChild) {
      const rootNodeUid = parseNode(firstChild, undefined, nodes, customModels)
      trees[treeId] = { id: treeId, nodes, rootNodeUid }
    }
  }

  // Parse includes
  const includes: string[] = []
  for (const inc of Array.from(root.querySelectorAll('include'))) {
    const path = inc.getAttribute('path')
    if (path) includes.push(path)
  }

  const mainTreeId = root.getAttribute('main_tree_to_execute') || undefined

  return { trees, nodesModel, includes, mainTreeId }
}

export function parseXmlToTree(xmlStr: string, treeId?: string): BehaviorTree | null {
  const project = parseXmlToProject(xmlStr)
  if (treeId) return project.trees[treeId] || null
  const ids = Object.keys(project.trees)
  return ids.length > 0 ? project.trees[ids[0]] : null
}
