// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { EXDB } from './lib/exercises.ts'
import { useStore } from './store/useStore.js'
import { useUI } from './store/useUI.js'
import { exConfigSheet } from './sheets.jsx'

// A weighted machine exercise: double progression adds the two rep steppers and the
// Epley deload stepper, four in one row (QA C6).
const ex = EXDB.find(e => e.id === '0009')
const mounted = []

function renderConfig(cfg) {
  exConfigSheet(ex, { sets: 3, reps: 10, weight: 40, mode: 'reps', ...cfg }, vi.fn())
  const sheet = useUI.getState().sheets.at(-1)
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  mounted.push(root)
  act(() => root.render(sheet.render(() => useUI.getState().closeSheet(sheet.id))))
  const row = [...host.querySelectorAll('.cfgrow')].find(r => r.querySelector('.stp-l')?.textContent.startsWith('Step'))
  return { host, row }
}

describe('exercise configuration progression row', () => {
  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    useUI.setState({ sheets: [] })
    useStore.setState(s => ({ S: { ...s.S, unit: 'kg' } }))
    document.body.innerHTML = ''
  })

  afterEach(() => {
    act(() => { mounted.splice(0).forEach(root => root.unmount()) })
  })

  it.each(['double', 'steady'])('marks the four-stepper %s-progression row so it can wrap into pairs on phones', (prog) => {
    const { row } = renderConfig({ prog, repsMin: 10, reps: 13, deloadFactor: 0.9 })
    expect(row.querySelectorAll('.stp-w')).toHaveLength(4)
    expect(row.classList.contains('cfgrow-4')).toBe(true)
    expect([...row.querySelectorAll('.num')].slice(1).map(input => Number(input.value))).toEqual([10, 13, 90])
  })

  it('leaves the shorter rows alone', () => {
    // linear on a weighted exercise: Step + Deload, two steppers
    const linear = renderConfig({ prog: 'linear' })
    expect(linear.row.querySelectorAll('.stp-w')).toHaveLength(2)
    expect(linear.row.classList.contains('cfgrow-4')).toBe(false)
    // double and steady on a body-weight exercise with nothing added: no Epley deload,
    // and no weight Step either (#583), so just the rep range
    for (const prog of ['double', 'steady']) {
      const bw = renderConfig({ prog, weight: 0, bodyweight: true })
      expect(bw.row).toBeUndefined()
      const range = [...bw.host.querySelectorAll('.cfgrow')].find(r => r.querySelector('.stp-l')?.textContent === 'Reps from')
      expect(range.querySelectorAll('.stp-w')).toHaveLength(2)
      expect(range.classList.contains('cfgrow-4')).toBe(false)
    }
  })
})
