/** what the Android app (.github/workflows/apk.yml) adds to the page; absent in a browser */
type NativeBridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<{ uri?: string }> }

/**
 * Hands a text file to you: the browser's download, or the share sheet in the Android app, which can't
 * save downloads. Resolves to false if the file wasn't handed over.
 */
export async function saveFile(name: string, text: string, type: string): Promise<boolean> {
  const native = (globalThis as { Capacitor?: NativeBridge }).Capacitor
  if (native?.nativePromise) {
    try {
      const file = await native.nativePromise('Filesystem', 'writeFile', { path: name, data: text, directory: 'CACHE', encoding: 'utf8' })
      await native.nativePromise('Share', 'share', { title: name, files: [file.uri] })
      return true
    } catch {
      return false // closed the share sheet, or it couldn't open
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
