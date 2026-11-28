/** Absolute URL of a page on the public site (job, company, blog pages live there, not in the admin app). */
export function siteLink(path: string): string {
  return useRuntimeConfig().public.siteUrl.replace(/\/+$/, '') + path
}
