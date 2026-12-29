<script setup lang="ts">
import type { AdminCompany, AdminDashboard, AdminJob } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Admin dashboard' })

const { api } = useApi()

const { data: stats, error } = await useAsyncData('admin-dashboard', () => api<AdminDashboard>('/admin/dashboard'))
const { data: queues, error: queuesError } = await useAsyncData('admin-queues', async () => {
  const [companies, jobs] = await Promise.all([
    api<{ data: AdminCompany[] }>('/admin/companies', { query: { approval_status: 'pending' } }),
    api<{ data: AdminJob[] }>('/admin/jobs', { query: { status: 'pending_review' } }),
  ])
  return { companies: companies.data.slice(0, 5), jobs: jobs.data.slice(0, 5) }
})

const money = (rows: Array<{ currency: string; amount: number }> | undefined) =>
  rows?.length ? rows.map(r => formatMoney(r.amount, r.currency)).join(' · ') : formatMoney(0, 'NPR')
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-h1">Dashboard</h1>
      <p class="mt-1 text-[15px] text-muted">Platform activity and the work waiting for review.</p>
    </div>

    <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" />

    <template v-if="stats">
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" class="sr-only">Statistics</h2>
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total users" :value="stats.users.total" icon="i-lucide-users" :hint="`${stats.users.candidates} candidates · ${stats.users.employers} employers · ${stats.users.admins} admins`" />
          <StatCard label="Verified employers" :value="stats.employers.verified" icon="i-lucide-badge-check" :hint="`${stats.employers.pending_approval} awaiting approval`" />
          <StatCard label="Active jobs" :value="stats.jobs.active" icon="i-lucide-briefcase" :hint="`${stats.jobs.expired} expired · ${stats.jobs.pending_review} pending review · ${stats.jobs.total} in total`" />
          <StatCard label="Applications" :value="stats.applications.total" icon="i-lucide-send" :hint="`${stats.applications.selected} selected`" />
          <StatCard label="Revenue (all time)" :value="money(stats.revenue.total)" icon="i-lucide-banknote" />
          <StatCard label="Revenue this month" :value="money(stats.revenue.this_month)" icon="i-lucide-calendar" />
          <StatCard label="Active subscriptions" :value="stats.subscriptions.active" icon="i-lucide-credit-card" />
          <StatCard label="Pending approvals" :value="stats.pending_approvals" icon="i-lucide-hourglass" hint="Companies and jobs waiting for review" />
        </div>
      </section>

      <div class="grid gap-4 lg:grid-cols-2">
        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-h2">Companies awaiting approval</h2>
              <UButton to="/employers?approval_status=pending" variant="link" color="neutral" :label="`View all (${stats.employers.pending_approval})`" />
            </div>
          </template>
          <p v-if="queuesError" class="text-sm text-error" role="alert">Could not load the queue: {{ errorMessage(queuesError) }}</p>
          <ul v-else-if="queues?.companies.length" class="divide-y divide-default">
            <li v-for="c in queues.companies" :key="c.id" class="flex items-center justify-between gap-3 py-2.5">
              <div class="min-w-0">
                <p class="truncate font-medium">{{ c.name }}</p>
                <p class="truncate text-[13px] text-muted">{{ c.owner?.email ?? c.email }} · {{ dateTime(c.created_at) }}</p>
              </div>
              <UButton :to="`/employers?approval_status=pending&q=${encodeURIComponent(c.name)}`" size="sm" color="neutral" variant="outline" label="Review" :aria-label="`Review ${c.name}`" />
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No companies are waiting.</p>
        </UCard>

        <UCard>
          <template #header>
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-h2">Jobs pending review</h2>
              <UButton to="/jobs?status=pending_review" variant="link" color="neutral" :label="`View all (${stats.jobs.pending_review})`" />
            </div>
          </template>
          <p v-if="queuesError" class="text-sm text-error" role="alert">Could not load the queue: {{ errorMessage(queuesError) }}</p>
          <ul v-else-if="queues?.jobs.length" class="divide-y divide-default">
            <li v-for="j in queues.jobs" :key="j.id" class="flex items-center justify-between gap-3 py-2.5">
              <div class="min-w-0">
                <p class="truncate font-medium">{{ j.title }}</p>
                <p class="truncate text-[13px] text-muted">{{ j.company?.name }} · {{ dateTime(j.created_at) }}</p>
              </div>
              <UButton :to="`/jobs?status=pending_review&q=${encodeURIComponent(j.title)}`" size="sm" color="neutral" variant="outline" label="Review" :aria-label="`Review ${j.title}`" />
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No jobs are waiting.</p>
        </UCard>
      </div>

      <UCard>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-h3">Open job reports</p>
            <p class="text-sm text-muted">{{ stats.open_reports }} {{ stats.open_reports === 1 ? 'report needs' : 'reports need' }} a decision.</p>
          </div>
          <UButton to="/job-reports?status=open" color="neutral" variant="outline" label="Review reports" />
        </div>
      </UCard>

      <UCard>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-h3">Open message reports</p>
            <p class="text-sm text-muted">{{ stats.open_message_reports }} {{ stats.open_message_reports === 1 ? 'report needs' : 'reports need' }} a decision.</p>
          </div>
          <UButton to="/message-reports?status=open" color="neutral" variant="outline" label="Review message reports" />
        </div>
      </UCard>
    </template>
  </div>
</template>
