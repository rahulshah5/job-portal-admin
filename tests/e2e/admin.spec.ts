import { expect, test, type Page } from '@playwright/test'
import { adminHeaders, API, gotoHydrated, loginAsAdmin, publicJobTitles, registerEmployer, uid } from './helpers'

// Job moderation is forced on for this test through the admin settings API (moderation.auto_approve overrides
// PORTAL_AUTO_APPROVE_JOBS) and restored afterwards.

/** Sets moderation.auto_approve and returns the previous value. */
async function setAutoApprove(page: Page, value: boolean): Promise<boolean> {
  const headers = await adminHeaders(page)
  const before = await page.request.get(`${API}/admin/settings`, { headers })
  expect(before.ok()).toBe(true)
  const previous = Boolean((await before.json()).settings['moderation.auto_approve'])
  const res = await page.request.put(`${API}/admin/settings`, { headers, data: { settings: { 'moderation.auto_approve': value } } })
  expect(res.ok()).toBe(true)
  return previous
}

test('admin approves a company and its job, which then appears publicly', async ({ page, request }) => {
  const email = `hr${uid()}@example.com`
  const title = `Moderated Job ${uid()}`

  // employer registers and waits for approval
  const employer = await registerEmployer(request, email, `Modco ${uid()} Pvt. Ltd.`)

  // admin signs in and turns job moderation on
  await loginAsAdmin(page)
  const previousAutoApprove = await setAutoApprove(page, false)

  try {
    // admin approves the company in the UI
    await gotoHydrated(page, '/employers?approval_status=pending')
    await page.getByRole('row', { name: new RegExp(email) }).click()
    await page.getByRole('button', { name: 'Approve' }).click()
    await page.getByRole('button', { name: 'Confirm' }).click()
    // The success toast only appears once the API accepted the approval; the drawer badge then reads "Approved".
    await expect(page.getByText('Company approved').first()).toBeVisible()
    await expect(page.getByRole('dialog').getByText('Approved', { exact: true }).first()).toBeVisible()

    // employer publishes -> pending review (not public yet)
    const categories = await (await request.get(`${API}/categories`, { headers: { Accept: 'application/json' } })).json()
    const draft = await request.post(`${API}/employer/jobs`, {
      headers: employer,
      data: {
        title, category_id: categories.data[0].id, type: 'full_time', work_mode: 'remote',
        description: '<p>A long enough description for this moderated vacancy so that publishing validation passes.</p>',
      },
    })
    expect(draft.ok(), await draft.text()).toBe(true)
    const published = await request.post(`${API}/employer/jobs/${(await draft.json()).job.id}/publish`, { headers: employer })
    expect(published.ok(), await published.text()).toBe(true)
    expect((await published.json()).job.status).toBe('pending_review')
    expect(await publicJobTitles(request, title)).not.toContain(title)

    // admin approves the job
    await gotoHydrated(page, '/jobs?status=pending_review')
    await page.getByRole('row', { name: new RegExp(title) }).click()
    await page.getByRole('button', { name: 'Approve job' }).click()
    await page.getByRole('button', { name: 'Confirm' }).click()
    await expect(page.getByText('Job approved').first()).toBeVisible()

    // now public
    expect(await publicJobTitles(request, title)).toContain(title)
  } finally {
    await setAutoApprove(page, previousAutoApprove)
  }
})

test('an account without the admin role cannot sign in', async ({ page, request }) => {
  const email = `hr${uid()}@example.com`
  await registerEmployer(request, email, `Notadmin ${uid()} Pvt. Ltd.`)

  await gotoHydrated(page, '/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('Str0ngPassw0rd')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL(/\/login/)
  expect((await page.context().cookies()).find(c => c.name === 'admin_auth_token')).toBeUndefined()
})

test('signed-out visitors are sent to the login page', async ({ page }) => {
  await gotoHydrated(page, '/employers')
  await expect(page).toHaveURL(/\/login\?redirect=(%2F|\/)employers$/)
})
