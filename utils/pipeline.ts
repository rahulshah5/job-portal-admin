export type Status = 'applied' | 'viewed' | 'screening' | 'shortlisted' | 'interview' | 'selected' | 'rejected' | 'withdrawn'

export const PIPELINE_COLUMNS: Status[] = ['applied', 'viewed', 'screening', 'shortlisted', 'interview', 'selected', 'rejected']

/** Mirrors the server: any move between two different columns, never into or out of `withdrawn`. */
export const canDrop = (from: Status, to: Status) => from !== to && from !== 'withdrawn' && to !== 'withdrawn'

export const statusLabel = (status: string) => status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ')

/**
 * Application stage chips — the only place colour appears in the design (DESIGN-BRIEF "Status chips").
 * Text / background / 1px border per stage, as Tailwind classes on the theme palettes (assets/css/main.css).
 */
export const STATUS_CHIP_CLASSES: Record<Status, string> = {
  applied: 'text-toned bg-elevated ring-ink-100',
  viewed: 'text-info bg-steel-50 ring-steel-100',
  screening: 'text-warning bg-ochre-50 ring-ochre-100',
  shortlisted: 'text-highlighted bg-elevated ring-default',
  interview: 'text-success bg-pine-50 ring-pine-100',
  selected: 'text-white bg-success ring-success',
  rejected: 'text-error bg-brick-50 ring-brick-100',
  withdrawn: 'text-muted bg-elevated ring-ink-100',
}

export const statusChipClass = (status: string) =>
  STATUS_CHIP_CLASSES[status as Status] ?? STATUS_CHIP_CLASSES.applied
