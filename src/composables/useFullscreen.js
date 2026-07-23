import { ref, onBeforeUnmount } from 'vue'

/**
 * Fullscreen helper with cross-browser + graceful fallback.
 * Some browsers (notably iOS Safari) don't support the element Fullscreen API,
 * so callers should also drive an in-app "immersive" layout regardless.
 */
export function useFullscreen() {
  const isFullscreen = ref(false)
  const isSupported =
    typeof document !== 'undefined' &&
    !!(
      document.fullscreenEnabled ||
      document.webkitFullscreenEnabled ||
      document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen
    )

  const getFsElement = () =>
    document.fullscreenElement || document.webkitFullscreenElement || null

  const sync = () => {
    isFullscreen.value = !!getFsElement()
  }

  const request = async (el) => {
    const target = el || document.documentElement
    try {
      if (target.requestFullscreen) await target.requestFullscreen()
      else if (target.webkitRequestFullscreen) await target.webkitRequestFullscreen()
    } catch {
      /* denied or unsupported — caller keeps immersive fallback */
    }
    sync()
  }

  const exit = async () => {
    try {
      if (document.exitFullscreen) await document.exitFullscreen()
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen()
    } catch {
      /* ignore */
    }
    sync()
  }

  const toggle = async (el) => {
    if (getFsElement()) await exit()
    else await request(el)
  }

  const events = ['fullscreenchange', 'webkitfullscreenchange']
  events.forEach((e) => document.addEventListener(e, sync))
  onBeforeUnmount(() => {
    events.forEach((e) => document.removeEventListener(e, sync))
  })

  return { isFullscreen, isSupported, request, exit, toggle }
}
