<script setup lang="ts">
import { PAYMENT_PURPOSE_LABELS, type AdminPayment, type FilterField } from '~/types/admin'

definePageMeta({ layout: 'admin', middleware: 'auth' })
useSeoMeta({ title: 'Payments' })

interface SubscriptionRow { id: number; company: { id: number; name: string } | null; plan: string | null; status: string; payment_id: number | null; starts_at: string | null; ends_at: string | null }

const { api } = useApi()
const route = useRoute()
const router = useRouter()
const dialogs = useAdminDialogs()

const view = computed(() => (route.query.view === 'subscriptions' ? 'subscriptions' : 'payments'))
const TABS = [{ label: 'Payments', value: 'payments' }, { label: 'Subscriptions', value: 'subscriptions' }]
// Switching views clears the filters: each endpoint validates its own.
const tab = computed({ get: () => view.value, set: (v: string) => { router.replace({ query: v === 'subscriptions' ? { view: v } : {} }) } })

const table = useDataTable<AdminPayment & SubscriptionRow>(() => view.value === 'subscriptions' ? '/admin/subscriptions' : '/admin/payments')

const PAYMENT_FILTERS: FilterField[] = [
  { key: 'status', label: 'Status', type: 'select', options: ['pending', 'paid', 'failed', 'refunded'].map(v => ({ label: humanize(v), value: v })) },
  { key: 'purpose', label: 'Purpose', type: 'select', options: Object.entries(PAYMENT_PURPOSE_LABELS).map(([value, label]) => ({ label, value })) },
  { key: 'company_id', label: 'Company ID', type: 'number' },
  { key: 'from', label: 'From', type: 'date' },
  { key: 'to', label: 'To', type: 'date' },
]
const SUB_FILTERS: FilterField[] = [
  { key: 'status', label: 'Status', type: 'select', options: ['pending', 'active', 'expired', 'cancelled'].map(v => ({ label: humanize(v), value: v })) },
]
const PAYMENT_COLUMNS = [
  { key: 'created_at', label: 'Date' },
  { key: 'company', label: 'Company' },
  { key: 'purpose', label: 'Purpose' },
  { key: 'amount', label: 'Amount' },
  { key: 'status', label: 'Status' },
  { key: 'receipt_no', label: 'Receipt' },
]
const SUB_COLUMNS = [
  { key: 'company', label: 'Company' },
  { key: 'plan', label: 'Plan' },
  { key: 'status', label: 'Status' },
  { key: 'starts_at', label: 'Starts' },
  { key: 'ends_at', label: 'Ends' },
  { key: 'payment_id', label: 'Payment' },
]

const selected = ref<number | null>(null)
const open = ref(false)
const { data: payment, refresh: refreshPayment, error: paymentError } = useAsyncData('admin-payment',
  () => selected.value ? api<{ payment: AdminPayment }>(`/admin/payments/${selected.value}`).then(r => r.payment) : Promise.resolve(null),
  { watch: [selected], immediate: false })

function select(row: AdminPayment) {
  if (view.value !== 'payments') return
  selected.value = row.id
  open.value = true
}

function refund(p: AdminPayment) {
  dialogs.askReason({
    title: `Refund ${formatMoney(p.amount, p.currency)}?`,
    description: 'Marks the payment refunded and ends its subscription or promotion. Return the money from the gateway dashboard.',
    label: 'Reason',
    maxlength: 500,
    danger: true,
    success: 'Payment marked refunded',
    run: reason => api(`/admin/payments/${p.id}/refund`, { method: 'POST', body: { reason } }),
    after: () => Promise.all([refreshPayment(), table.refresh()]),
  })
}
const gatewayRef = (p: AdminPayment) => (p.payload as { gateway_ref?: string } | null | undefined)?.gateway_ref ?? null
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-h1">Payments</h1>
      <p class="mt-1 text-[15px] text-muted">Gateway payments, receipts and subscriptions.</p>
    </div>

    <div class="mb-4 overflow-x-auto">
      <UTabs v-model="tab" :items="TABS" :content="false" size="sm" class="min-w-max" />
    </div>
    <AdminFilterBar :key="view" :fields="view === 'payments' ? PAYMENT_FILTERS : SUB_FILTERS" :values="route.query" @change="table.setFilter" />
    <UAlert v-if="table.error.value" color="error" variant="subtle" :description="errorMessage(table.error.value)" class="mb-4" />

    <AdminDataTable
      :caption="view === 'payments' ? 'Payments' : 'Subscriptions'"
      :columns="view === 'payments' ? PAYMENT_COLUMNS : SUB_COLUMNS"
      :rows="table.rows.value"
      :meta="table.meta.value"
      :loading="table.status.value === 'pending'"
      :selectable="view === 'payments'"
      @select="select"
      @page="table.setPage"
    >
      <template #cell-created_at="{ row }"><span class="whitespace-nowrap">{{ dateTime(row.created_at) }}</span></template>
      <template #cell-company="{ row }">{{ row.company?.name ?? '—' }}</template>
      <template #cell-purpose="{ row }">{{ PAYMENT_PURPOSE_LABELS[row.purpose] ?? humanize(row.purpose) }}</template>
      <template #cell-amount="{ row }"><span class="tabular-nums">{{ formatMoney(row.amount, row.currency) }}</span></template>
      <template #cell-status="{ row }"><UBadge :color="statusTone(row.status)" variant="subtle" :label="humanize(row.status)" /></template>
      <template #cell-receipt_no="{ row }">{{ row.receipt_no ?? '—' }}</template>
      <template #cell-plan="{ row }">{{ humanize(row.plan) || '—' }}</template>
      <template #cell-starts_at="{ row }">{{ dateTime(row.starts_at) }}</template>
      <template #cell-ends_at="{ row }">{{ dateTime(row.ends_at) }}</template>
      <template #cell-payment_id="{ row }">{{ row.payment_id ? `#${row.payment_id}` : '—' }}</template>
    </AdminDataTable>

    <USlideover v-model:open="open" :title="payment ? `Payment #${payment.id}` : 'Payment'" :description="payment?.reference" :ui="{ content: 'w-full sm:max-w-lg' }">
      <template #body>
        <UAlert v-if="paymentError" color="error" variant="subtle" :description="errorMessage(paymentError)" />
        <div v-else-if="payment" class="space-y-5">
          <dl class="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-muted">Status</dt><dd><UBadge :color="statusTone(payment.status)" variant="subtle" :label="humanize(payment.status)" /></dd>
            <dt class="text-muted">Amount</dt><dd>{{ formatMoney(payment.amount, payment.currency) }}</dd>
            <dt class="text-muted">Purpose</dt><dd>{{ PAYMENT_PURPOSE_LABELS[payment.purpose] ?? humanize(payment.purpose) }}</dd>
            <dt class="text-muted">Company</dt><dd>{{ payment.company?.name ?? '—' }}</dd>
            <dt class="text-muted">Paid by</dt><dd>{{ payment.user ? `${payment.user.name} (${payment.user.email})` : '—' }}</dd>
            <dt class="text-muted">Gateway</dt><dd>{{ humanize(payment.gateway) }}</dd>
            <dt class="text-muted">Gateway ref.</dt><dd class="break-all font-mono text-[13px]">{{ gatewayRef(payment) ?? '—' }}</dd>
            <dt class="text-muted">Transaction ID</dt><dd class="break-all font-mono text-[13px]">{{ payment.gateway_txn_id ?? '—' }}</dd>
            <dt class="text-muted">Receipt no.</dt><dd>{{ payment.receipt_no ?? '—' }}</dd>
            <dt class="text-muted">Created</dt><dd>{{ dateTime(payment.created_at) }}</dd>
            <dt class="text-muted">Paid</dt><dd>{{ dateTime(payment.paid_at) }}</dd>
            <template v-if="payment.subscription"><dt class="text-muted">Subscription</dt><dd>{{ humanize(payment.subscription.plan) }} · {{ humanize(payment.subscription.status) }}</dd></template>
          </dl>
          <UButton v-if="payment.status === 'paid'" color="error" variant="outline" label="Refund" @click="refund(payment)" />
          <details>
            <summary class="cursor-pointer text-sm text-muted hover:text-highlighted">Gateway payload</summary>
            <pre class="mt-2 max-h-80 overflow-auto rounded-md bg-elevated p-2 text-xs">{{ JSON.stringify(payment.payload ?? {}, null, 2) }}</pre>
          </details>
        </div>
        <p v-else class="text-muted">Loading…</p>
        <AdminActionDialogs :state="dialogs" />
      </template>
    </USlideover>
  </div>
</template>
