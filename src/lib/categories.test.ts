import { describe, expect, it } from 'vitest'
import { categoryUse, moveTargets, removeCategory } from './categories'
import { data, rule, tx } from '../test/fixtures'
import type { AppData, Category } from './types'

const cat = (id: string, over: Partial<Category> = {}): Category => ({ id, name: id, icon: '🏷️', kind: 'expense', color: '#fff', ...over })

function sample(): AppData {
  const d = data({
    categories: [cat('food'), cat('food-meals', { parentId: 'food' }), cat('snacks'), cat('travel'), cat('salary', { kind: 'income' })],
    transactions: [tx({ id: 't1', categoryId: 'snacks' }), tx({ id: 't2', categoryId: 'food-meals' })],
    recurring: [rule({ id: 'r1', categoryId: 'snacks' })],
    periodBudgets: [
      {
        id: 'p1',
        name: 'Until payday',
        start: '2026-01-01',
        end: '2026-01-31',
        lines: [
          { id: 'l1', label: 'Food', categoryIds: ['food', 'snacks'], amount: 3000 },
          { id: 'l2', label: 'Treats', categoryIds: ['snacks'], amount: 500 },
        ],
      },
    ],
  })
  return { ...d, plan: { ...d.plan, lines: [{ id: 'pl', label: 'Snacks', categoryIds: ['snacks'], a: 1, b: 1 }] } }
}

describe('deleting a category', () => {
  it('counts what uses it', () => {
    expect(categoryUse(sample(), 'snacks')).toEqual({ entries: 1, repeating: 1, budgetLines: 3, subcategories: 0 })
    expect(categoryUse(sample(), 'food')).toEqual({ entries: 0, repeating: 0, budgetLines: 1, subcategories: 1 })
  })

  it('only offers categories of the same kind, not itself or its subcategories', () => {
    expect(moveTargets(sample(), 'food').map((c) => c.id)).toEqual(['snacks', 'travel'])
  })

  it('moves entries, repeating entries and budget lines before deleting', () => {
    const out = removeCategory(sample(), 'snacks', 'food')
    expect(out.categories.map((c) => c.id)).not.toContain('snacks')
    expect(out.transactions.find((t) => t.id === 't1')?.categoryId).toBe('food')
    expect(out.recurring[0].categoryId).toBe('food')
    // a line that had both keeps one copy, amounts stay as they were
    expect(out.periodBudgets[0].lines).toEqual([
      { id: 'l1', label: 'Food', categoryIds: ['food'], amount: 3000 },
      { id: 'l2', label: 'Treats', categoryIds: ['food'], amount: 500 },
    ])
    expect(out.plan.lines[0].categoryIds).toEqual(['food'])
  })

  it('refuses to delete a used category without somewhere to move things', () => {
    expect(() => removeCategory(sample(), 'snacks')).toThrow()
    expect(() => removeCategory(sample(), 'snacks', 'salary')).toThrow()
  })

  it('deletes an unused category straight away', () => {
    expect(removeCategory(sample(), 'travel').categories.map((c) => c.id)).toEqual(['food', 'food-meals', 'snacks', 'salary'])
  })

  it('moves subcategories under the new home, or to the top level', () => {
    const toTop = removeCategory(sample(), 'food', 'travel')
    expect(toTop.categories.find((c) => c.id === 'food-meals')?.parentId).toBe('travel')
    const d = sample()
    d.categories.push(cat('lunch', { parentId: 'travel' }))
    const toChild = removeCategory(d, 'food', 'lunch')
    expect(toChild.categories.find((c) => c.id === 'food-meals')?.parentId).toBeUndefined()
    expect(toChild.transactions.find((t) => t.id === 't2')?.categoryId).toBe('food-meals')
    // the line that counted Food (and so its subcategory) still counts it
    expect(toChild.periodBudgets[0].lines[0].categoryIds).toEqual(['lunch', 'food-meals', 'snacks'])
  })
})
