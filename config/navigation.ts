export type NavItem = { label: string; to: string; icon: string }

export const adminNav: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: 'i-lucide-layout-dashboard' },
  { label: 'Users', to: '/users', icon: 'i-lucide-users' },
  { label: 'Employers', to: '/employers', icon: 'i-lucide-building-2' },
  { label: 'Jobs', to: '/jobs', icon: 'i-lucide-briefcase' },
  { label: 'Job reports', to: '/job-reports', icon: 'i-lucide-flag' },
  { label: 'Message reports', to: '/message-reports', icon: 'i-lucide-message-square-warning' },
  { label: 'Applications', to: '/applications', icon: 'i-lucide-send' },
  { label: 'Featured jobs', to: '/featured', icon: 'i-lucide-star' },
  { label: 'Taxonomy', to: '/taxonomy', icon: 'i-lucide-tags' },
  { label: 'Payments', to: '/payments', icon: 'i-lucide-banknote' },
  { label: 'Plans', to: '/plans', icon: 'i-lucide-layers' },
  { label: 'Promotions', to: '/promotions', icon: 'i-lucide-megaphone' },
  { label: 'Reports', to: '/reports', icon: 'i-lucide-bar-chart-3' },
  { label: 'Content', to: '/cms', icon: 'i-lucide-newspaper' },
  { label: 'Email templates', to: '/email-templates', icon: 'i-lucide-mail' },
  { label: 'Settings', to: '/settings', icon: 'i-lucide-settings' },
  { label: 'Audit log', to: '/audit-log', icon: 'i-lucide-scroll-text' },
  { label: 'Account security', to: '/security', icon: 'i-lucide-shield' },
]
