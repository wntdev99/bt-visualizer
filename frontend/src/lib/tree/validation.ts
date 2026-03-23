/**
 * Tree validation: cycle detection, port validation, structure checks.
 */
import type { BTProject, BehaviorTree, BTNode } from '../../types/tree-model'

export interface ValidationError {
  severity: 'error' | 'warning'
  nodeUid?: string
  treeId?: string
  message: string
}

export function validateProject(project: BTProject): ValidationError[] {
  const errors: ValidationError[] = []

  // Check for duplicate tree IDs (inherently handled by map keys)

  // Validate each tree
  for (const [treeId, tree] of Object.entries(project.trees)) {
    errors.push(...validateTree(tree, project))
  }

  // Check for inter-tree cycles (SubTree references)
  errors.push(...detectSubTreeCycles(project))

  return errors
}

export function validateTree(tree: BehaviorTree, project?: BTProject): ValidationError[] {
  const errors: ValidationError[] = []

  // Check root exists
  if (!tree.nodes[tree.rootNodeUid]) {
    errors.push({
      severity: 'error',
      treeId: tree.id,
      message: `Root node ${tree.rootNodeUid} not found`,
    })
    return errors
  }

  for (const node of Object.values(tree.nodes)) {
    // Structure checks
    if (node.category === 'Decorator' && node.children.length > 1) {
      errors.push({
        severity: 'error',
        treeId: tree.id,
        nodeUid: node.uid,
        message: `Decorator "${node.registrationName}" must have exactly 1 child, has ${node.children.length}`,
      })
    }

    if (node.category === 'Condition' && node.children.length > 0) {
      errors.push({
        severity: 'error',
        treeId: tree.id,
        nodeUid: node.uid,
        message: `Condition "${node.registrationName}" cannot have children`,
      })
    }

    if (node.category === 'Action' && node.children.length > 0) {
      errors.push({
        severity: 'error',
        treeId: tree.id,
        nodeUid: node.uid,
        message: `Action "${node.registrationName}" cannot have children`,
      })
    }

    if (node.category === 'Control' && node.children.length === 0) {
      errors.push({
        severity: 'warning',
        treeId: tree.id,
        nodeUid: node.uid,
        message: `Control "${node.registrationName}" has no children`,
      })
    }

    // SubTree reference validation
    if (node.category === 'SubTree' && project) {
      const targetTreeId = node.registrationName === 'SubTree'
        ? node.ports.find((p) => p.name === 'ID')?.value
        : node.registrationName
      if (targetTreeId && !project.trees[targetTreeId]) {
        errors.push({
          severity: 'error',
          treeId: tree.id,
          nodeUid: node.uid,
          message: `SubTree references unknown tree "${targetTreeId}"`,
        })
      }
    }

    // Port validation: check blackboard key references
    for (const port of node.ports) {
      if (port.value.startsWith('{') && port.value.endsWith('}')) {
        // Valid blackboard reference format
      } else if (port.value === '') {
        errors.push({
          severity: 'warning',
          treeId: tree.id,
          nodeUid: node.uid,
          message: `Port "${port.name}" has empty value`,
        })
      }
    }

    // Check children references are valid
    for (const childUid of node.children) {
      if (!tree.nodes[childUid]) {
        errors.push({
          severity: 'error',
          treeId: tree.id,
          nodeUid: node.uid,
          message: `Child ${childUid} not found in tree`,
        })
      }
    }
  }

  return errors
}

function detectSubTreeCycles(project: BTProject): ValidationError[] {
  const errors: ValidationError[] = []

  // Build dependency graph
  const deps: Record<string, Set<string>> = {}
  for (const [treeId, tree] of Object.entries(project.trees)) {
    deps[treeId] = new Set()
    for (const node of Object.values(tree.nodes)) {
      if (node.category === 'SubTree') {
        const targetId = node.registrationName === 'SubTree'
          ? node.ports.find((p) => p.name === 'ID')?.value
          : node.registrationName
        if (targetId && project.trees[targetId]) {
          deps[treeId].add(targetId)
        }
      }
    }
  }

  // DFS cycle detection
  const visited = new Set<string>()
  const stack = new Set<string>()

  function dfs(treeId: string): boolean {
    if (stack.has(treeId)) {
      errors.push({
        severity: 'error',
        treeId,
        message: `Circular SubTree dependency detected involving "${treeId}"`,
      })
      return true
    }
    if (visited.has(treeId)) return false

    visited.add(treeId)
    stack.add(treeId)

    for (const dep of deps[treeId] || []) {
      if (dfs(dep)) return true
    }

    stack.delete(treeId)
    return false
  }

  for (const treeId of Object.keys(project.trees)) {
    dfs(treeId)
  }

  return errors
}
