import type { AppData, Category, Account, MonthlyPlan } from './types'

export const DEFAULT_CATEGORIES: Category[] = [
  // expense parents
  { id: 'family', name: 'Family Support', kind: 'expense', icon: '🏡', color: '#f472b6' },
  { id: 'subs', name: 'Subscriptions', kind: 'expense', icon: '🔁', color: '#a78bfa' },
  { id: 'subs-ai', name: 'AI / Work Tools', kind: 'expense', icon: '🤖', color: '#a78bfa', parentId: 'subs' },
  { id: 'subs-gym', name: 'Gym', kind: 'expense', icon: '🏋️', color: '#8b5cf6', parentId: 'subs' },
  { id: 'subs-mobile', name: 'Mobile Packages', kind: 'expense', icon: '📶', color: '#c4b5fd', parentId: 'subs' },
  { id: 'food', name: 'Food', kind: 'expense', icon: '🍜', color: '#fb923c' },
  { id: 'food-meals', name: 'Daily Meals & Groceries', kind: 'expense', icon: '🍛', color: '#fb923c', parentId: 'food' },
  { id: 'food-cafes', name: 'Cafes & Dining Out', kind: 'expense', icon: '☕', color: '#f97316', parentId: 'food' },
  { id: 'transport', name: 'Commute & Transport', kind: 'expense', icon: '🚇', color: '#22d3ee' },
  { id: 'oneoff', name: 'One-Off / Gear', kind: 'expense', icon: '🎧', color: '#facc15' },
  { id: 'bills', name: 'Bills & Utilities', kind: 'expense', icon: '💡', color: '#60a5fa' },
  { id: 'health', name: 'Health', kind: 'expense', icon: '🩺', color: '#4ade80' },
  { id: 'misc', name: 'Misc', kind: 'expense', icon: '🧺', color: '#94a3b8' },
  // income
  { id: 'salary', name: 'Monthly Salary', kind: 'income', icon: '💼', color: '#34d399' },
  { id: 'freelance', name: 'Freelance / Side Income', kind: 'income', icon: '🛠️', color: '#2dd4bf' },
  { id: 'other-income', name: 'Other Income', kind: 'income', icon: '🎁', color: '#86efac' },
]

export const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'main', name: 'Main Account', kind: 'bank', color: '#3b82f6', spendable: true },
  { id: 'cash', name: 'Cash', kind: 'cash', color: '#34d399', spendable: true },
  { id: 'savings', name: 'Savings', kind: 'savings', color: '#22d3ee', spendable: false },
]

export const DEFAULT_PLAN: MonthlyPlan = {
  salary: 0,
  active: 'a',
  nameA: 'Plan A',
  nameB: 'Plan B',
  lines: [
    { id: 'p-family', label: 'Family Support', categoryIds: ['family'], a: 0, b: 0 },
    { id: 'p-subs', label: 'Subscriptions', categoryIds: ['subs'], a: 0, b: 0 },
    { id: 'p-transport', label: 'Commute & Transport', categoryIds: ['transport'], a: 0, b: 0 },
    { id: 'p-food', label: 'Food, Coffee & Social', categoryIds: ['food'], a: 0, b: 0 },
    { id: 'p-misc', label: 'Buffer / Misc', categoryIds: [], catchAll: true, a: 0, b: 0 },
    { id: 'p-save', label: 'Savings', categoryIds: [], savings: true, a: 0, b: 0 },
  ],
}

export const emptyData = (): AppData => ({
  app: 'spendwise',
  version: 1,
  currency: 'PKR',
  accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a })),
  categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
  transactions: [],
  recurring: [],
  periodBudgets: [],
  setAside: [],
  plan: structuredClone(DEFAULT_PLAN),
})
