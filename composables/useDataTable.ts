import type { LocationQueryRaw } from 'vue-router'

export interface TableMeta { current_page: number; last_page: number; total: number }

/** Admin indexes come in two shapes: `{ data, meta }` (resources) and a bare Laravel paginator. */
type PageResponse<T> = { data: T[]; meta?: TableMeta } & Partial<TableMeta>

function normaliseMeta(res: PageResponse<unknown> | null | undefined): TableMeta | undefined {
  if (!res) return undefined
  if (res.meta) return res.meta
  if (res.current_page !== undefined) return { current_page: res.current_page, last_page: res.last_page ?? 1, total: res.total ?? res.data.length }
  return undefined
}

const isEmpty = (v: unknown) => v === '' || v === null || v === undefined

const clean = (q: Record<string, unknown>) => Object.fromEntries(Object.entries(q).filter(([, v]) => !isEmpty(v))) as LocationQueryRaw

/**
 * Server-paginated list bound to the URL: the query string is the single source of truth for filters,
 * `page` and `sort`, so a filtered view can be linked to and survives a reload. Any filter change resets `page`.
 */
export function useDataTable<T = Record<string, unknown>>(endpoint: MaybeRefOrGetter<string>, defaults: Record<string, unknown> = {}) {
  const route = useRoute()
  const router = useRouter()
  const { api } = useApi()

  const query = computed(() => ({ ...defaults, ...clean(route.query as Record<string, unknown>) }))
  const path = computed(() => toValue(endpoint))

  const { data, status, error, refresh } = useAsyncData(
    `dt:${toValue(endpoint)}`,
    () => api<PageResponse<T>>(path.value, { query: query.value }),
    { watch: [query, path] },
  )

  const rows = computed<T[]>(() => data.value?.data ?? [])
  const meta = computed(() => normaliseMeta(data.value))

  const setFilter = (patch: Record<string, unknown>) => router.replace({ query: clean({ ...route.query, ...patch, page: undefined }) })
  const setPage = (page: number) => router.replace({ query: clean({ ...route.query, page: page > 1 ? String(page) : undefined }) })
  const setSort = (key: string) => setFilter({ sort: route.query.sort === key ? `-${key}` : key })

  return { rows, meta, status, error, query, setFilter, setPage, setSort, refresh }
}
