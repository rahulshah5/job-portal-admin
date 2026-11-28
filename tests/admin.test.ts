import { afterEach, describe, expect, it, vi } from 'vitest'
import { isInlineViewable, openOrDownloadBlob, statusTone, viewableBlob } from '~/utils/admin'

describe('viewableBlob', () => {
  it.each(['application/pdf', 'image/png', 'image/jpeg', 'IMAGE/PNG', 'application/pdf; charset=binary'])('lets %s open in a tab', (type) => {
    expect(isInlineViewable(type)).toBe(true)
    const blob = new Blob(['x'], { type })
    expect(viewableBlob(blob)).toEqual({ blob, inline: true })
  })

  it.each(['text/html', 'image/svg+xml', 'application/javascript', 'text/xml', ''])('forces %s to download as octet-stream', (type) => {
    const res = viewableBlob(new Blob(['<script>alert(1)</script>'], { type }))
    expect(res.inline).toBe(false)
    expect(res.blob.type).toBe('application/octet-stream')
  })
})

describe('statusTone', () => {
  it('maps statuses to tones and defaults to neutral', () => {
    expect(statusTone('approved')).toBe('success')
    expect(statusTone('suspended')).toBe('error')
    expect(statusTone('something-else')).toBe('neutral')
  })
})

describe('openOrDownloadBlob', () => {
  const setup = (opened: object | null) => {
    const open = vi.spyOn(window, 'open').mockReturnValue(opened as Window | null)
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const created: Blob[] = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => { created.push(b as Blob); return `blob:${created.length}` })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    return { open, click, created }
  }
  afterEach(() => vi.restoreAllMocks())

  it('opens a PDF in a new tab and detaches the opener', () => {
    const tab = { opener: 'parent' }
    const { open, click } = setup(tab)
    openOrDownloadBlob(new Blob(['%PDF'], { type: 'application/pdf' }), 'reg.pdf')
    expect(open).toHaveBeenCalledWith('blob:1', '_blank')
    expect(tab.opener).toBeNull()
    expect(click).not.toHaveBeenCalled()
  })

  it('downloads a PDF when the pop-up is blocked', () => {
    const { click } = setup(null)
    openOrDownloadBlob(new Blob(['%PDF'], { type: 'application/pdf' }), 'reg.pdf')
    expect(click).toHaveBeenCalledOnce()
  })

  it('never opens HTML; downloads it as octet-stream', () => {
    const { open, click, created } = setup({ opener: null })
    openOrDownloadBlob(new Blob(['<script>x</script>'], { type: 'text/html' }), 'evil.html')
    expect(open).not.toHaveBeenCalled()
    expect(click).toHaveBeenCalledOnce()
    expect(created[0]!.type).toBe('application/octet-stream')
  })
})
