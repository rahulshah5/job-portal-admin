import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { ADMIN_EMAIL, ADMIN_PASSWORD } from './env'

export const API = 'http://localhost:8000/api/v1'
export const password = 'Str0ngPassw0rd'
export const uid = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

/**
 * Navigate and wait for the Nuxt app to mount, so clicks and v-model input are not lost to a not-yet-interactive page.
 * Retries once: the first cold visit to a route on the Vite dev server can trigger a dependency re-optimisation reload
 * that aborts the initial navigation.
 */
export async function gotoHydrated(page: Page, url: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      await page.goto(url, { timeout: 30_000 })
      await page.waitForFunction(() => {
        const nuxt = (window as unknown as { useNuxtApp?: () => { isHydrating: boolean } }).useNuxtApp?.()
        return nuxt !== undefined && !nuxt.isHydrating
      }, undefined, { timeout: 20_000 })
      return
    } catch (e) {
      if (attempt >= 2) throw e
    }
  }
}

/** Signs the seeded admin in through the login page; leaves the browser on the dashboard. */
export async function loginAsAdmin(page: Page) {
  await gotoHydrated(page, '/login')
  await page.getByLabel('Email').fill(ADMIN_EMAIL)
  await page.getByLabel('Password').fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await page.waitForURL(url => url.pathname === '/')
}

/** Bearer headers for the admin signed in on `page` (the console keeps its token in the `admin_auth_token` cookie). */
export async function adminHeaders(page: Page) {
  const token = (await page.context().cookies()).find(c => c.name === 'admin_auth_token')?.value
  return { Accept: 'application/json', Authorization: `Bearer ${decodeURIComponent(token ?? '')}` }
}

// Registration is limited to 6 requests per minute per IP (throttle:auth-sensitive) and every e2e request comes
// from the same IP, so the suite can hit the limit. On a 429 wait for Retry-After and try again.
async function postWithRetry(request: APIRequestContext, url: string, data: object) {
  for (let attempt = 1; ; attempt++) {
    const res = await request.post(url, { headers: { Accept: 'application/json' }, data })
    if (res.status() === 429 && attempt < 3) {
      await sleep((Number(res.headers()['retry-after']) || 60) * 1000 + 1000)
      continue
    }
    expect(res.ok(), `POST ${url}: ${res.status()} ${await res.text()}`).toBe(true)
    return res.json()
  }
}

/** Registers an employer through the API (the public site owns that UI) and returns bearer headers for it. */
export async function registerEmployer(request: APIRequestContext, email: string, companyName: string) {
  const { token } = await postWithRetry(request, `${API}/auth/register/employer`, {
    name: 'Mod Owner', email, phone: '9811111111', password, password_confirmation: password,
    company_name: companyName, city: 'Kathmandu', country: 'Nepal', registration_number: 'REG-M', terms: true,
  })
  return { Accept: 'application/json', Authorization: `Bearer ${token}` }
}

/** Titles of the jobs the public listing returns for `q`. */
export async function publicJobTitles(request: APIRequestContext, q: string): Promise<string[]> {
  const res = await request.get(`${API}/jobs`, { headers: { Accept: 'application/json' }, params: { q } })
  expect(res.ok()).toBe(true)
  return (await res.json()).data.map((job: { title: string }) => job.title)
}
