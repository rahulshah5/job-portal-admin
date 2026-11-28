import { describe, expect, it } from 'vitest'
import { registerEndpoint, mountSuspended } from '@nuxt/test-utils/runtime'
import { getQuery } from 'h3'
import { defineComponent, h } from 'vue'
import { useDataTable } from '~/composables/useDataTable'

const seen: Record<string, unknown>[] = []
registerEndpoint('/api/v1/admin/users', (event) => { seen.push(getQuery(event)); return { data: [{ id: 1 }], meta: { current_page: Number(getQuery(event).page ?? 1), last_page: 3, total: 55 } } })
// Some admin indexes return a bare Laravel paginator (pagination fields at the top level).
registerEndpoint('/api/v1/admin/audit-logs', () => ({ current_page: 2, last_page: 4, total: 61, per_page: 20, data: [{ id: 9 }] }))

async function harness(endpoint = '/admin/users') {
  let table!: ReturnType<typeof useDataTable>
  await mountSuspended(defineComponent({ setup() { table = useDataTable(endpoint, { per_page: 20 }); return () => h('div') } }))
  return table
}

describe('useDataTable', () => {
  it('sends defaults plus the URL query and exposes rows and meta', async () => {
    seen.length = 0
    const table = await harness()
    await table.refresh()
    expect(seen.at(-1)).toMatchObject({ per_page: '20' })
    expect(table.rows.value).toEqual([{ id: 1 }])
    expect(table.meta.value?.total).toBe(55)
  })

  it('resets to page 1 when a filter changes and keeps page when only paging', async () => {
    const table = await harness()
    await table.setPage(3)
    expect(useRoute().query.page).toBe('3')
    await table.setFilter({ role: 'candidate' })
    expect(useRoute().query.role).toBe('candidate')
    expect(useRoute().query.page).toBeUndefined()
  })

  it('drops empty filters from the URL', async () => {
    const table = await harness()
    await table.setFilter({ q: 'asha' })
    await table.setFilter({ q: '' })
    expect(useRoute().query.q).toBeUndefined()
  })

  it('toggles sort direction on the same key', async () => {
    const table = await harness()
    await table.setSort('name')
    expect(useRoute().query.sort).toBe('name')
    await table.setSort('name')
    expect(useRoute().query.sort).toBe('-name')
    await table.setFilter({ sort: undefined })
  })

  it('normalises a bare paginator into rows and meta', async () => {
    const table = await harness('/admin/audit-logs')
    await table.refresh()
    expect(table.rows.value).toEqual([{ id: 9 }])
    expect(table.meta.value).toMatchObject({ current_page: 2, last_page: 4, total: 61 })
  })
})
