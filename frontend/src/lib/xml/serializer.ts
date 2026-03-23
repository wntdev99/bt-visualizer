/**
 * BTCPP v4 XML Serializer - converts internal tree model to XML string.
 */
import type { BTNode, BTProject, BehaviorTree, TreeNodesModel } from '../../types/tree-model'
import type { PortDefinition } from '../../types/node-types'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function serializeNode(node: BTNode, tree: BehaviorTree, indent: string): string {
  const attrs: string[] = []

  if (node.instanceName) {
    attrs.push(`name="${escapeXml(node.instanceName)}"`)
  }

  for (const port of node.ports) {
    attrs.push(`${port.name}="${escapeXml(port.value)}"`)
  }

  const attrStr = attrs.length > 0 ? ' ' + attrs.join(' ') : ''
  const tag = node.registrationName

  if (node.children.length === 0) {
    return `${indent}<${tag}${attrStr}/>`
  }

  const lines: string[] = []
  lines.push(`${indent}<${tag}${attrStr}>`)

  for (const childUid of node.children) {
    const child = tree.nodes[childUid]
    if (child) {
      lines.push(serializeNode(child, tree, indent + '    '))
    }
  }

  lines.push(`${indent}</${tag}>`)
  return lines.join('\n')
}

function serializeTree(tree: BehaviorTree): string {
  const lines: string[] = []
  lines.push(`    <BehaviorTree ID="${escapeXml(tree.id)}">`)

  const rootNode = tree.nodes[tree.rootNodeUid]
  if (rootNode) {
    lines.push(serializeNode(rootNode, tree, '        '))
  }

  lines.push('    </BehaviorTree>')
  return lines.join('\n')
}

function serializeNodesModel(model: TreeNodesModel): string {
  const entries = Object.entries(model.nodeModels)
  if (entries.length === 0) return ''

  const lines: string[] = ['    <TreeNodesModel>']

  for (const [nodeId, def] of entries) {
    const tag = def.category
    if (def.ports.length === 0) {
      lines.push(`        <${tag} ID="${escapeXml(nodeId)}"/>`)
    } else {
      lines.push(`        <${tag} ID="${escapeXml(nodeId)}">`)
      for (const port of def.ports) {
        const portTag = port.direction === 'input' ? 'input_port'
          : port.direction === 'output' ? 'output_port'
          : 'inout_port'
        const portAttrs: string[] = [`name="${escapeXml(port.name)}"`]
        if (port.type) portAttrs.push(`type="${escapeXml(port.type)}"`)
        if (port.defaultValue) portAttrs.push(`default="${escapeXml(port.defaultValue)}"`)
        const desc = port.description ? escapeXml(port.description) : ''
        if (desc) {
          lines.push(`            <${portTag} ${portAttrs.join(' ')}>${desc}</${portTag}>`)
        } else {
          lines.push(`            <${portTag} ${portAttrs.join(' ')}/>`)
        }
      }
      lines.push(`        </${tag}>`)
    }
  }

  lines.push('    </TreeNodesModel>')
  return lines.join('\n')
}

export function serializeProjectToXml(project: BTProject): string {
  const lines: string[] = []

  const mainAttr = project.mainTreeId
    ? ` main_tree_to_execute="${escapeXml(project.mainTreeId)}"`
    : ''

  lines.push(`<root BTCPP_format="4"${mainAttr}>`)

  // Includes
  for (const inc of project.includes) {
    lines.push(`    <include path="${escapeXml(inc)}"/>`)
  }

  // Trees
  for (const tree of Object.values(project.trees)) {
    lines.push(serializeTree(tree))
  }

  // Nodes model
  const modelStr = serializeNodesModel(project.nodesModel)
  if (modelStr) {
    lines.push(modelStr)
  }

  lines.push('</root>')
  return lines.join('\n')
}

export function serializeTreeToXml(tree: BehaviorTree, format = '4'): string {
  const lines: string[] = []
  lines.push(`<root BTCPP_format="${format}">`)
  lines.push(serializeTree(tree))
  lines.push('</root>')
  return lines.join('\n')
}
