<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Reports' })

type Row = Record<string, string | number>
type Report = Record<string, Row[] | Record<string, number>>

const { api } = useApi()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const TYPES = [
  { label: 'Candidates', value: 'candidates' },
  { label: 'Employers', value: 'employers' },
  { label: 'Jobs', value: 'jobs' },
]
const type = computed({
  get: () => (['candidates', 'employers', 'jobs'].includes(route.query.type as string) ? route.query.type as string : 'candidates'),
  set: (v: string) => { router.replace({ query: { ...route.query, type: v } }) },
})

// Default range: the last 30 days. The API accepts at most 366 days.
const from = ref((route.query.from as string) || isoDaysAgo(30))
const to = ref((route.query.to as string) || isoDaysAgo(0))
function applyRange() {
  router.replace({ query: { ...route.query, from: from.value, to: to.value } })
}
const range = computed(() => ({ from: (route.query.from as string) || isoDaysAgo(30), to: (route.query.to as string) || isoDaysAgo(0) }))

const { data: report, status, error } = await useAsyncData('admin-report',
  () => api<Report>(`/admin/reports/${type.value}`, { query: range.value }),
  { watch: [type, range] })

/** Sections the API can export, per report type, with how to show them. */
const SECTIONS: Record<string, Array<{ key: string; title: string; chart?: boolean }>> = {
  candidates: [
    { key: 'registered', title: 'Registrations per day', chart: true },
    { key: 'popular_categories', title: 'Popular categories (by applications)' },
    { key: 'popular_locations', title: 'Popular candidate locations' },
  ],
  employers: [
    { key: 'registered', title: 'Registrations per day', chart: true },
    { key: 'most_active_companies', title: 'Most active companies' },
  ],
  jobs: [
    { key: 'by_category', title: 'Jobs by category' },
    { key: 'by_location', title: 'Jobs by location' },
    { key: 'by_type', title: 'Jobs by type' },
    { key: 'applications_per_job', title: 'Applications per job (top 20)' },
  ],
}

const totals = computed(() => (report.value?.totals ?? {}) as Record<string, number>)
const rows = (key: string) => (report.value?.[key] ?? []) as Row[]
const series = (key: string) => rows(key).map(r => ({ label: String(r.date), value: Number(r.count) }))
const columnsOf = (key: string) => Object.keys(rows(key)[0] ?? {})

const exporting = ref<string | null>(null)
async function exportCsv(section: string) {
  exporting.value = section
  try {
    const qs = new URLSearchParams({ section, ...range.value }).toString()
    const { url, filename } = await useAuthedBlob(`/admin/reports/${type.value}/export?${qs}`)
    saveBlob(url, filename)
  } catch (e) {
    toast.add({ title: 'Export failed', description: errorMessage(e), color: 'error' })
  } finally {
    exporting.value = null
  }
}
</script>

<template>
  <div class="space-y-5">
    <div>
      <h1 class="text-h1">Reports</h1>
      <p class="mt-1 text-[15px] text-muted">Registrations and activity for a date range of up to 366 days.</p>
    </div>

    <div class="overflow-x-auto">
      <UTabs v-model="type" :items="TYPES" :content="false" size="sm" class="min-w-max" />
    </div>

    <form class="flex flex-wrap items-end gap-3" @submit.prevent="applyRange">
      <UFormField label="From"><UInput v-model="from" type="date" :max="to" required /></UFormField>
      <UFormField label="To"><UInput v-model="to" type="date" :min="from" required /></UFormField>
      <UButton type="submit" label="Show report" />
    </form>

    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" />
    <p v-else-if="status === 'pending' && !report" class="text-muted">Loading…</p>

    <template v-if="report">
      <div class="grid gap-3 sm:grid-cols-3">
        <StatCard v-for="(value, key) in totals" :key="key" :label="humanize(String(key))" :value="value" />
      </div>

      <UCard v-for="section in SECTIONS[type]" :key="section.key">
        <template #header>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-h2">{{ section.title }}</h2>
            <UButton
              color="neutral"
              variant="outline"
              icon="i-lucide-download"
              label="Export CSV"
              :aria-label="`Export CSV: ${section.title}`"
              :loading="exporting === section.key"
              @click="exportCsv(section.key)"
            />
          </div>
        </template>
        <BarChart v-if="section.chart" :data="series(section.key)" :aria-label="`${section.title}, ${range.from} to ${range.to}`" />
        <div v-else-if="rows(section.key).length" class="overflow-x-auto">
          <table class="w-full min-w-[24rem] text-left text-sm">
            <thead class="text-[13px] text-muted">
              <tr><th v-for="c in columnsOf(section.key)" :key="c" scope="col" class="py-1.5 pr-4 font-medium">{{ humanize(c) }}</th></tr>
            </thead>
            <tbody class="divide-y divide-default">
              <tr v-for="(r, i) in rows(section.key)" :key="i">
                <td v-for="c in columnsOf(section.key)" :key="c" class="py-2 pr-4" :class="typeof r[c] === 'number' ? 'tabular-nums' : ''">{{ c === 'type' ? humanize(String(r[c])) : r[c] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="text-sm text-muted">No data for this range.</p>
      </UCard>
    </template>
  </div>
</template>
