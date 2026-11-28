import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePolling } from '~/composables/usePolling'

describe('usePolling', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('calls immediately, then on the interval, and stops', async () => {
    const fn = vi.fn().mockResolvedValue(undefined)
    const { start, stop } = usePolling(fn, 1000)

    start()
    await vi.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(2500)
    expect(fn).toHaveBeenCalledTimes(3)

    stop()
    await vi.advanceTimersByTimeAsync(5000)
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('never overlaps a slow call', async () => {
    let resolve!: () => void
    const fn = vi.fn(() => new Promise<void>(r => { resolve = r }))
    const { start, stop } = usePolling(fn, 1000)

    start()
    await vi.advanceTimersByTimeAsync(3500)
    expect(fn).toHaveBeenCalledTimes(1)
    resolve()
    await vi.advanceTimersByTimeAsync(1000)
    expect(fn).toHaveBeenCalledTimes(2)
    stop()
  })

  it('keeps a single loop when stopped and restarted while a call is in flight', async () => {
    let resolveFirst!: () => void
    const fn = vi.fn()
      .mockImplementationOnce(() => new Promise<void>(r => { resolveFirst = r }))
      .mockResolvedValue(undefined)
    const { start, stop } = usePolling(fn, 1000)

    start()
    await vi.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1)

    stop()
    start()
    resolveFirst()
    await vi.advanceTimersByTimeAsync(0)

    // Only the new loop may tick: one call per interval, not two.
    await vi.advanceTimersByTimeAsync(1000)
    expect(fn).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1000)
    expect(fn).toHaveBeenCalledTimes(3)

    // ...and stop() must end it completely.
    stop()
    await vi.advanceTimersByTimeAsync(5000)
    expect(fn).toHaveBeenCalledTimes(3)
  })
})
