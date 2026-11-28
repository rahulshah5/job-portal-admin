export async function useAuthedBlob(path: string) {
  const { api } = useApi()
  const res = await api.raw<Blob>(path, { responseType: 'blob' })
  const disposition = res.headers.get('content-disposition') ?? ''
  const filename = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)?.[1] ?? 'download'

  const blob = res._data as Blob
  return { url: URL.createObjectURL(blob), blob, filename: decodeURIComponent(filename) }
}
