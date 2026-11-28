import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import DashboardShell from '~/components/DashboardShell.vue'
import type { NavItem } from '~/config/navigation'

const nav: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: 'i-lucide-home' },
  { label: 'Users', to: '/users', icon: 'i-lucide-users' },
  { label: 'Jobs', to: '/jobs', icon: 'i-lucide-briefcase' },
]

const originalMatchMedia = window.matchMedia

// Emulate a viewport: `matches` is the answer for every media query (useMediaQuery('(min-width: 1024px)')).
function setViewport(desktop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: desktop,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

// Pages are behind the auth middleware, so mount as a signed-in admin.
registerEndpoint('/api/v1/auth/me', () => ({
  user: { id: 1, name: 'Asha', email: 'a@x.test', phone: null, role: 'admin', status: 'active', email_verified: true, two_factor_enabled: false, company: null },
}))

beforeEach(() => {
  useCookie('admin_auth_token').value = 'test-token'
  // The store created at app boot (before the cookie was set) holds a stale token ref; rebuild it.
  useNuxtApp().$pinia._s.delete('auth')
})

afterEach(() => {
  window.matchMedia = originalMatchMedia
  useCookie('admin_auth_token').value = null
})

function mountShell(route = '/') {
  return mountSuspended(DashboardShell, {
    route,
    props: { title: 'Admin', nav },
    slots: { default: () => 'PAGE BODY' },
    attachTo: document.body,
  })
}

describe('DashboardShell', () => {
  it('renders the title, nav labels and slot content', async () => {
    const wrapper = await mountShell()

    expect(wrapper.text()).toContain('Admin')
    expect(wrapper.text()).toContain('Dashboard')
    expect(wrapper.text()).toContain('Users')
    expect(wrapper.text()).toContain('PAGE BODY')
    wrapper.unmount()
  })

  describe('mobile drawer', () => {
    it('is inert and hidden from assistive tech while closed on a small viewport', async () => {
      setViewport(false)
      const wrapper = await mountShell()
      const aside = wrapper.get('aside')

      expect(aside.attributes('inert')).toBeDefined()
      expect(aside.attributes('aria-hidden')).toBe('true')
      expect(wrapper.get('button[aria-label="Open menu"]').attributes('aria-expanded')).toBe('false')
      expect(wrapper.get('button[aria-label="Open menu"]').attributes('aria-controls')).toBe(aside.attributes('id'))
      wrapper.unmount()
    })

    it('stays interactive on a desktop viewport', async () => {
      setViewport(true)
      const wrapper = await mountShell()
      const aside = wrapper.get('aside')

      expect(aside.attributes('inert')).toBeUndefined()
      expect(aside.attributes('aria-hidden')).toBeUndefined()
      wrapper.unmount()
    })

    it('opens via the menu button and closes on Escape', async () => {
      setViewport(false)
      const wrapper = await mountShell()
      const button = wrapper.get('button[aria-label="Open menu"]')

      await button.trigger('click')
      expect(button.attributes('aria-expanded')).toBe('true')
      expect(wrapper.get('aside').attributes('inert')).toBeUndefined()
      expect(wrapper.get('aside').attributes('aria-hidden')).toBeUndefined()

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      await nextTick()

      expect(button.attributes('aria-expanded')).toBe('false')
      expect(wrapper.get('aside').attributes('inert')).toBeDefined()
      wrapper.unmount()
    })
  })

  describe('active link', () => {
    it('highlights only the root item on the root route', async () => {
      const wrapper = await mountShell('/')
      const links = wrapper.findAll('nav a')
      const current = links.filter(l => l.attributes('aria-current') === 'page')

      expect(current).toHaveLength(1)
      expect(current[0]!.text()).toContain('Dashboard')
      expect(links[1]!.classes()).not.toContain('text-primary')
      wrapper.unmount()
    })

    it('does not highlight the root item on a child route', async () => {
      const wrapper = await mountShell('/users')
      const [root, users, jobs] = wrapper.findAll('nav a')

      expect(root!.attributes('aria-current')).toBeUndefined()
      expect(root!.classes()).not.toContain('text-primary')
      expect(users!.attributes('aria-current')).toBe('page')
      expect(users!.classes()).toContain('text-primary')
      expect(jobs!.attributes('aria-current')).toBeUndefined()
      wrapper.unmount()
    })
  })

  it('links to the public site in the header', async () => {
    const wrapper = await mountShell()
    const link = wrapper.get('header').findAll('a').find(a => a.text().includes('View site'))

    expect(link?.attributes('href')).toBe(useRuntimeConfig().public.siteUrl)
    expect(link?.attributes('target')).toBe('_blank')
    wrapper.unmount()
  })
})
