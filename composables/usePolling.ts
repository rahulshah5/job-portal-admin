/**
 * Runs `fn` immediately and then every `intervalMs` after the previous call settles (so calls never overlap).
 * Ticks are skipped while the tab is hidden; polling stops when the calling component unmounts.
 */
export function usePolling(fn: () => Promise<void>, intervalMs: number) {
  let timer: ReturnType<typeof setTimeout> | null = null
  let inFlight = false
  // Each start() opens a new generation; stop() closes it. A tick belonging to an older generation
  // (e.g. one whose `fn` was still in flight across a stop → start) never reschedules itself,
  // so there is only ever one timer loop.
  let generation = 0
  let running = false

  async function tick(gen: number) {
    if (gen !== generation || !running) return
    if (!(typeof document !== 'undefined' && document.hidden) && !inFlight) {
      inFlight = true
      try {
        await fn()
      } catch {
        // A failed poll must not kill the loop; the next tick retries.
      } finally {
        inFlight = false
      }
    }
    if (gen === generation && running) timer = setTimeout(() => tick(gen), intervalMs)
  }

  const start = () => {
    if (running) return
    running = true
    generation++
    void tick(generation)
  }
  const stop = () => {
    running = false
    generation++
    if (timer) clearTimeout(timer)
    timer = null
  }

  if (getCurrentInstance()) onBeforeUnmount(stop)

  return { start, stop }
}
