/**
 * The backend casts date fields to ISO datetime strings (e.g. "2020-01-01T00:00:00.000000Z").
 * `<input type="date">` only accepts `YYYY-MM-DD` and silently renders blank on anything else,
 * making a saved date look lost when a form re-opens for editing.
 */
export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return ''
  return value.slice(0, 10)
}
