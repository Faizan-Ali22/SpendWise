import { describe, expect, it } from 'vitest'
import { emojiRow, suggestEmoji } from './emoji'

describe('suggestEmoji', () => {
  it('matches English and Roman Urdu words', () => {
    expect(suggestEmoji('Gifts')[0]).toBe('🎁')
    expect(suggestEmoji('Petrol')[0]).toBe('⛽')
    expect(suggestEmoji('Sadqa')[0]).toBe('🤲')
    expect(suggestEmoji('Kiraya')[0]).toBe('🏠')
    expect(suggestEmoji('Jazz packages')[0]).toBe('📱')
  })
  it('matches while still typing', () => {
    expect(suggestEmoji('Gym')[0]).toBe('🏋️')
    expect(suggestEmoji('groc')[0]).toBe('🛒')
  })
  it('matches multi-word keys', () => {
    expect(suggestEmoji('Ice cream')).toContain('🍰')
  })
  it('returns nothing for unknown or very short names', () => {
    expect(suggestEmoji('zzqx')).toEqual([])
    expect(suggestEmoji('a')).toEqual([])
  })
})

describe('emojiRow', () => {
  it('puts suggestions first and keeps 8 without repeats', () => {
    const row = emojiRow('Gifts')
    expect(row[0]).toBe('🎁')
    expect(row).toHaveLength(8)
    expect(new Set(row).size).toBe(8)
  })
})
