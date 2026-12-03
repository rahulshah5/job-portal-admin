<script setup lang="ts">
import type { AdminCompany, CompanyDocument } from '~/types/admin'

/**
 * Company review drawer: profile, owner, documents (opened through an authenticated download), jobs and
 * recent admin activity, with every approval / verification action behind a confirm or reason dialog.
 */
const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ companyId: number | null }>()
const emit = defineEmits<{ changed: [] }>()

const { api } = useApi()
const toast = useToast()
const dialogs = useAdminDialogs()

const { data: company, refresh, error } = useAsyncData(
  'admin-company',
  () => props.companyId ? api<{ company: AdminCompany }>(`/admin/companies/${props.companyId}`).then(r => r.company) : Promise.resolve(null),
  { watch: [() => props.companyId], immediate: false },
)
const { data: jobs, refresh: refreshJobs } = useAsyncData(
  'admin-company-jobs',
  () => props.companyId
    ? api<{ data: Array<{ id: number; title: string; status: string; applications_count: number | null; created_at: string | null }>; total: number }>(`/admin/companies/${props.companyId}/jobs`)
    : Promise.resolve(null),
  { watch: [() => props.companyId], immediate: false },
)
watch(open, (v) => { if (v && props.companyId) { refresh(); refreshJobs() } })

async function changed() {
  await refresh()
  emit('changed')
}

const post = (path: string, body?: Record<string, unknown>) => api(`/admin/companies/${company.value!.id}/${path}`, { method: 'POST', body })

// Manual balance credit/debit (goodwill, corrections). Whole NPR, signed; a note is required and audit-logged.
const adjustment = reactive({ amount: null as number | null, note: '' })
watch(() => props.companyId, () => Object.assign(adjustment, { amount: null, note: '' }))
function adjustWallet() {
  const amount = Number(adjustment.amount)
  if (!amount || !adjustment.note.trim()) return
  const verb = amount > 0 ? `Add NPR ${amount.toLocaleString()} to` : `Remove NPR ${Math.abs(amount).toLocaleString()} from`
  dialogs.ask({
    title: `${verb} ${company.value!.name}'s balance?`,
    description: `Note: ${adjustment.note.trim()}`,
    danger: amount < 0,
    success: 'Balance updated',
    run: () => post('wallet-adjustments', { amount, note: adjustment.note.trim() }),
    after: async () => { Object.assign(adjustment, { amount: null, note: '' }); await changed() },
  })
}

function approve() {
  dialogs.ask({
    title: `Approve ${company.value!.name}?`,
    description: 'The employer can post jobs and is notified by email.',
    success: 'Company approved',
    run: () => post('approve'),
    after: changed,
  })
}

function reject() {
  dialogs.askReason({ title: `Reject ${company.value!.name}?`, label: 'Reason', description: 'The employer sees this reason.', danger: true, success: 'Company rejected', run: reason => post('reject', { reason }), after: changed })
}

function suspend() {
  dialogs.askReason({ title: `Suspend ${company.value!.name}?`, label: 'Reason', description: 'Their jobs stop being shown and the team cannot post.', danger: true, success: 'Company suspended', run: reason => post('suspend', { reason }), after: changed })
}

function verify() {
  dialogs.ask({
    title: `Verify ${company.value!.name}?`,
    description: 'A verified badge is shown on the company and its jobs.',
    success: 'Company verified',
    run: () => post('verify'),
    after: changed,
  })
}

function forceVerify() {
  dialogs.ask({
    title: 'Force verify without the checks?',
    description: 'Verification normally needs an approved company and an approved registration document. Forcing it is recorded in the audit log.',
    success: 'Company verified',
    run: () => post('verify', { force: true }),
    after: changed,
  })
}

function unverify() {
  dialogs.ask({ title: `Remove the verified badge from ${company.value!.name}?`, success: 'Verification removed', run: () => post('unverify'), after: changed })
}

function togglePhone() {
  const verified = !company.value!.phone_verified_at
  dialogs.ask({
    title: verified ? 'Mark the phone number as verified?' : 'Mark the phone number as not verified?',
    success: verified ? 'Phone marked verified' : 'Phone marked unverified',
    run: () => post('phone-verified', { verified }),
    after: changed,
  })
}

function reviewDocument(doc: CompanyDocument, status: 'approved' | 'rejected') {
  dialogs.askReason({
    title: `${status === 'approved' ? 'Approve' : 'Reject'} ${doc.original_name}?`,
    label: 'Note',
    required: status === 'rejected',
    danger: status === 'rejected',
    success: status === 'approved' ? 'Document approved' : 'Document rejected',
    run: note => api(`/admin/company-documents/${doc.id}/review`, { method: 'POST', body: { status, note: note || null } }),
    after: changed,
  })
}

async function openDocument(doc: CompanyDocument) {
  try {
    const { url, blob, filename } = await useAuthedBlob(`/admin/company-documents/${doc.id}/download`)
    URL.revokeObjectURL(url)
    // Employer-uploaded file: only PDF / PNG / JPEG may open in a tab on our origin; anything else is downloaded.
    openOrDownloadBlob(blob, filename)
  } catch (e) {
    toast.add({ title: 'Could not open the document', description: errorMessage(e), color: 'error' })
  }
}

const verifyBlocked = computed(() => {
  const c = company.value
  if (!c || c.is_verified) return null
  if (c.approval_status !== 'approved') return 'Only approved companies can be verified.'
  const ok = c.documents?.some(d => d.type === 'registration' && d.status === 'approved')
  return ok ? null : 'An approved registration document is required before verification.'
})
</script>

<template>
  <USlideover v-model:open="open" :title="company?.name ?? 'Company'" :description="company ? `Registered ${dateTime(company.created_at)}` : undefined" :ui="{ content: 'w-full sm:max-w-xl' }">
    <template #body>
      <UAlert v-if="error" color="error" variant="subtle" :description="errorMessage(error)" />
      <div v-else-if="company" class="space-y-6">
        <div class="flex flex-wrap items-center gap-2">
          <UBadge :color="statusTone(company.approval_status)" variant="subtle" size="lg" :label="humanize(company.approval_status)" />
          <UBadge v-if="company.is_verified" color="neutral" variant="outline" size="lg" icon="i-lucide-badge-check" label="Verified" />
        </div>
        <UAlert v-if="company.rejection_reason && company.approval_status !== 'approved'" color="neutral" variant="subtle" title="Reason given" :description="company.rejection_reason" />

        <div class="flex flex-wrap gap-2">
          <UButton v-if="company.approval_status !== 'approved'" label="Approve" @click="approve" />
          <UButton v-if="company.approval_status === 'pending'" color="error" variant="outline" label="Reject" @click="reject" />
          <UButton v-if="company.approval_status === 'approved'" color="error" variant="outline" label="Suspend" @click="suspend" />
          <UButton v-if="!company.is_verified && !verifyBlocked" color="neutral" variant="outline" label="Verify" @click="verify" />
          <UButton v-if="company.is_verified" color="neutral" variant="outline" label="Unverify" @click="unverify" />
        </div>
        <div v-if="verifyBlocked" class="rounded-lg border border-default p-3 text-sm">
          <p class="text-muted">{{ verifyBlocked }}</p>
          <UButton class="mt-2" size="sm" color="neutral" variant="outline" label="Force verify" @click="forceVerify" />
        </div>

        <section>
          <h3 class="text-h3 mb-2">Profile</h3>
          <dl class="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
            <dt class="text-muted">Email</dt><dd class="break-all">{{ company.email ?? '—' }}</dd>
            <dt class="text-muted">Phone</dt>
            <dd class="flex flex-wrap items-center gap-2">
              {{ company.phone ?? '—' }}
              <USwitch
                :model-value="!!company.phone_verified_at"
                label="Phone verified"
                @update:model-value="togglePhone"
              />
            </dd>
            <dt class="text-muted">City</dt><dd>{{ company.city ?? '—' }}</dd>
            <dt class="text-muted">Registration no.</dt><dd>{{ company.registration_number ?? '—' }}</dd>
            <dt class="text-muted">Jobs</dt><dd>{{ company.jobs_count ?? 0 }}</dd>
            <dt class="text-muted">Applications</dt><dd>{{ company.applications_count ?? 0 }}</dd>
          </dl>
        </section>

        <section v-if="company.owner">
          <h3 class="text-h3 mb-2">Owner</h3>
          <p class="text-sm">{{ company.owner.name }} · <span class="break-all">{{ company.owner.email }}</span></p>
          <p class="text-[13px] text-muted">Account {{ humanize(company.owner.status).toLowerCase() }}</p>
        </section>

        <section>
          <h3 class="text-h3 mb-2">Team</h3>
          <ul v-if="company.team?.length" class="space-y-1 text-sm">
            <li v-for="m in company.team" :key="m.id">
              {{ m.name }} · <span class="break-all">{{ m.email }}</span>
              <span class="text-[13px] text-muted"> · recruiter, {{ humanize(m.status).toLowerCase() }}</span>
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No recruiters besides the owner.</p>
          <p v-if="company.pending_invitations" class="mt-1 text-[13px] text-muted">{{ company.pending_invitations }} pending {{ company.pending_invitations === 1 ? 'invitation' : 'invitations' }}</p>
        </section>

        <section v-if="company.wallet">
          <h3 class="text-h3 mb-2">Balance</h3>
          <p class="text-sm"><span class="font-medium">{{ formatMoney(company.wallet.balance, 'NPR') }}</span> · {{ company.wallet.unlocks_count }} {{ company.wallet.unlocks_count === 1 ? 'candidate' : 'candidates' }} unlocked</p>
          <form class="mt-2 flex flex-wrap items-end gap-2" @submit.prevent="adjustWallet">
            <UFormField label="Adjust (NPR)" hint="Negative to remove"><UInput v-model.number="adjustment.amount" type="number" class="w-32" /></UFormField>
            <UFormField label="Note" class="min-w-48 flex-1"><UInput v-model="adjustment.note" maxlength="255" placeholder="e.g. Launch credit" class="w-full" /></UFormField>
            <UButton type="submit" color="neutral" variant="outline" label="Apply" :disabled="!adjustment.amount || !adjustment.note.trim()" />
          </form>
          <ul v-if="company.wallet.recent.length" class="mt-3 space-y-1 text-[13px]">
            <li v-for="t in company.wallet.recent" :key="t.id" class="flex justify-between gap-2">
              <span class="text-muted">{{ humanize(t.type) }}<template v-if="t.note"> · {{ t.note }}</template><template v-if="t.by"> · {{ t.by }}</template></span>
              <span :class="t.amount < 0 ? 'text-error' : 'text-success'">{{ t.amount < 0 ? '−' : '+' }}{{ formatMoney(Math.abs(t.amount), 'NPR') }}</span>
            </li>
          </ul>
        </section>

        <section>
          <h3 class="text-h3 mb-2">Documents</h3>
          <ul v-if="company.documents?.length" class="divide-y divide-default rounded-lg border border-default">
            <li v-for="doc in company.documents" :key="doc.id" class="flex flex-wrap items-center gap-2 p-3">
              <div class="min-w-0 flex-1">
                <UButton variant="link" color="neutral" class="p-0 text-left" :label="doc.original_name" @click="openDocument(doc)" />
                <p class="text-[13px] text-muted">{{ humanize(doc.type) }} · {{ humanize(doc.status) }}<template v-if="doc.note"> · {{ doc.note }}</template></p>
              </div>
              <UButton size="sm" color="neutral" variant="outline" :label="`Approve`" :aria-label="`Approve document ${doc.original_name}`" :disabled="doc.status === 'approved'" @click="reviewDocument(doc, 'approved')" />
              <UButton size="sm" color="error" variant="outline" :label="`Reject`" :aria-label="`Reject document ${doc.original_name}`" :disabled="doc.status === 'rejected'" @click="reviewDocument(doc, 'rejected')" />
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No documents uploaded.</p>
        </section>

        <section>
          <h3 class="text-h3 mb-2">Jobs</h3>
          <ul v-if="jobs?.data.length" class="divide-y divide-default text-sm">
            <li v-for="j in jobs.data" :key="j.id" class="flex items-center justify-between gap-2 py-2">
              <NuxtLink :to="`/jobs?q=${encodeURIComponent(j.title)}`" class="truncate hover:underline">{{ j.title }}</NuxtLink>
              <JobStatusBadge :status="j.status" />
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No jobs yet.</p>
        </section>

        <section>
          <h3 class="text-h3 mb-2">Recent activity</h3>
          <ul v-if="company.recent_activity?.length" class="space-y-2 text-sm">
            <li v-for="a in company.recent_activity" :key="a.id">
              <span class="font-medium">{{ humanize(a.action.split('.').pop()) }}</span>
              by {{ a.admin?.name ?? 'system' }} · {{ dateTime(a.created_at) }}
              <p v-if="a.reason" class="text-[13px] text-muted">{{ a.reason }}</p>
            </li>
          </ul>
          <p v-else class="text-sm text-muted">No admin activity yet.</p>
        </section>
      </div>
      <p v-else class="text-muted">Loading…</p>

      <AdminActionDialogs :state="dialogs" />
    </template>
  </USlideover>
</template>
