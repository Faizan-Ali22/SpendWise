import type { AppData } from './types'

export interface CategoryUse {
  entries: number
  repeating: number
  /** period budget lines and monthly plan lines that list it */
  budgetLines: number
  subcategories: number
}

export function categoryUse(d: AppData, id: string): CategoryUse {
  const inLine = (l: { categoryIds: string[] }) => l.categoryIds.includes(id)
  return {
    entries: d.transactions.filter((t) => t.categoryId === id).length,
    repeating: d.recurring.filter((r) => r.categoryId === id).length,
    budgetLines: d.periodBudgets.reduce((n, p) => n + p.lines.filter(inLine).length, 0) + d.plan.lines.filter(inLine).length,
    subcategories: d.categories.filter((c) => c.parentId === id).length,
  }
}

export function isUsed(u: CategoryUse): boolean {
  return u.entries + u.repeating + u.budgetLines > 0
}

/** categories that can take over from `id`: same kind, not itself or one of its subcategories */
export function moveTargets(d: AppData, id: string) {
  const cat = d.categories.find((c) => c.id === id)
  if (!cat) return []
  return d.categories.filter((c) => c.kind === cat.kind && c.id !== id && c.parentId !== id)
}

/**
 * Delete a category. Entries, repeating entries and budget lines that use it
 * move to `moveTo` (needed when it's used anywhere, so nothing is left pointing
 * at a category that no longer exists). Its subcategories move under `moveTo`
 * when that's a top-level category, or become top-level otherwise.
 */
export function removeCategory(d: AppData, id: string, moveTo?: string): AppData {
  const cat = d.categories.find((c) => c.id === id)
  if (!cat) return d
  const target = moveTo ? moveTargets(d, id).find((c) => c.id === moveTo) : undefined
  if (isUsed(categoryUse(d, id)) && !target) throw new Error('Pick a category to move its entries to first')
  const to = target?.id
  const newParent = target && !target.parentId ? target.id : undefined
  // a line that listed the parent counted its subcategories too; keep counting them if they become top-level
  const orphans = newParent ? [] : d.categories.filter((c) => c.parentId === id).map((c) => c.id)
  const swap = <T extends { categoryIds: string[] }>(l: T): T => {
    if (!l.categoryIds.includes(id)) return l
    const ids = l.categoryIds.flatMap((c) => (c === id ? [...(to ? [to] : []), ...orphans] : [c]))
    return { ...l, categoryIds: [...new Set(ids)] }
  }
  return {
    ...d,
    categories: d.categories.filter((c) => c.id !== id).map((c) => (c.parentId === id ? { ...c, parentId: newParent } : c)),
    transactions: to ? d.transactions.map((t) => (t.categoryId === id ? { ...t, categoryId: to } : t)) : d.transactions,
    recurring: to ? d.recurring.map((r) => (r.categoryId === id ? { ...r, categoryId: to } : r)) : d.recurring,
    periodBudgets: d.periodBudgets.map((p) => (p.lines.some((l) => l.categoryIds.includes(id)) ? { ...p, lines: p.lines.map(swap) } : p)),
    plan: d.plan.lines.some((l) => l.categoryIds.includes(id)) ? { ...d.plan, lines: d.plan.lines.map(swap) } : d.plan,
  }
}
