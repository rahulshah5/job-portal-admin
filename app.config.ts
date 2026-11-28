// Design system v4: palettes are defined in assets/css/main.css (@theme), component defaults here.
// Controls are radius 6 (rounded-md), cards radius 8 (rounded-lg), tags radius 5; components are
// separated by 1px rules, never shadows — overlays (modal, slideover, menus, toasts) keep theirs.
const fieldVariants = ['outline', 'subtle'] as const

// Text fields: 44px min height, 1px #DCDCE0 border, focus = ink border + soft 3px outline, error = error border + tint.
const fieldTheme = {
  // Disabled = Fill background, Text 3, full opacity (style guide).
  slots: { base: 'disabled:bg-elevated disabled:text-muted disabled:opacity-100' },
  variants: {
    size: {
      md: { base: 'min-h-11 px-3.5 py-2' },
      lg: { base: 'min-h-12 px-4 py-2.5' },
      xl: { base: 'min-h-12 px-4 py-2.5' },
    },
  },
  compoundVariants: [
    { color: 'primary', variant: [...fieldVariants], class: 'outline-(--ui-border) focus-visible:ring-primary' },
    { color: 'error', highlight: true, class: 'bg-error/5' },
  ],
}

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'ink',
      neutral: 'grey',
      success: 'pine',
      warning: 'ochre',
      error: 'brick',
      info: 'steel',
    },
    button: {
      slots: { base: 'rounded-md font-medium justify-center' },
      variants: {
        size: {
          xs: { base: 'ui-btn-compact min-h-8' },
          sm: { base: 'ui-btn-compact min-h-9 px-3 text-[13.5px]' },
          md: { base: 'min-h-11 px-4 py-2 text-sm' },
          lg: { base: 'min-h-12 px-5 py-2.5 text-[15px]' },
          xl: { base: 'min-h-12 px-6 py-3 text-[15px]' },
        },
      },
      compoundVariants: [
        // Primary: ink → #000 on hover; disabled = fill background, muted text.
        { color: 'primary', variant: 'solid', class: 'hover:bg-ink-600 active:bg-ink-600 disabled:bg-elevated disabled:text-dimmed aria-disabled:bg-elevated aria-disabled:text-dimmed disabled:opacity-100 aria-disabled:opacity-100' },
        // Secondary (white + #DCDCE0 border) and Tonal (fill) read in ink — for primary outline too,
        // which would otherwise draw a half-ink border.
        { color: ['neutral', 'primary'], variant: 'outline', class: 'ring-accented text-highlighted bg-default hover:bg-elevated active:bg-elevated' },
        { color: 'neutral', variant: 'soft', class: 'text-highlighted' },
        // Destructive: error text on an error-tint border.
        { color: 'error', variant: 'outline', class: 'ring-brick-100 hover:bg-error/5' },
        // Icon-only buttons keep a square touch target.
        { square: true, size: 'md', class: 'min-w-11' },
        { square: true, size: ['lg', 'xl'], class: 'min-w-12' },
        // Inline text links stay inline.
        { variant: 'link', class: 'min-h-0' },
      ],
    },
    card: {
      // 1px Rule border, radius 8, no shadow.
      slots: { root: 'rounded-lg shadow-none' },
    },
    badge: {
      slots: { base: 'rounded-[5px] font-medium' },
      variants: {
        size: {
          xs: { base: 'rounded-[5px]' },
          sm: { base: 'rounded-[5px] text-[11px]/4' },
          md: { base: 'rounded-[5px] text-[12.5px]/4 px-2 py-0.5' },
          lg: { base: 'rounded-[5px] text-[13.5px]/5 px-2.5 py-1' },
          xl: { base: 'rounded-[5px]' },
        },
      },
    },
    input: fieldTheme,
    inputMenu: fieldTheme,
    inputNumber: {
      compoundVariants: fieldTheme.compoundVariants,
      variants: { size: { md: 'min-h-11 px-3.5 py-2' } },
    },
    select: fieldTheme,
    selectMenu: fieldTheme,
    textarea: {
      compoundVariants: fieldTheme.compoundVariants,
      variants: { size: { md: { base: 'px-3.5 py-2.5' } } },
    },
    formField: {
      slots: {
        label: 'text-[13.5px] font-medium text-toned',
        description: 'text-[13px] text-muted',
        hint: 'text-[13px] text-muted',
        help: 'mt-1.5 text-[13px] text-muted',
        error: 'mt-1.5 text-[13px] font-medium text-error',
      },
    },
  },
})
