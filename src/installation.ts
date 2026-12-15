// A standalone HTML file needs no server, cache, registration or
// installation prompt. Only the optional loopback app edition opts in.
type Offer = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> }
let offer: Offer | null = null,
  installed = false,
  busy = false
let status: 'checking' | 'ready' | 'failed' | 'updated' = 'checking'
const version = () => document.documentElement.dataset.desktop
export function desktopEdition() {
  return !!version() && location.hostname === '127.0.0.1' && location.pathname === '/coral-haven/'
}
export function drawSetup() {
  if (!desktopEdition()) return
  const label = document.querySelector<HTMLElement>('#desktop-status')
  const button = document.querySelector<HTMLButtonElement>('[data-do="install-app"]')
  if (!label || !button) return
  const canInstall = !!offer && status === 'ready' && !installed
  button.hidden = !canInstall
  button.disabled = busy
  const message =
    status === 'checking'
      ? 'Preparing the offline copy. Keep the local server open.'
      : status === 'failed'
        ? 'Offline copy unavailable. Keep the game file and use your browser’s usual save settings.'
        : status === 'updated'
          ? 'A different edition is ready. Save a backup and reopen the app.'
          : installed
            ? 'Ready offline on this device.'
            : 'Ready offline. ' +
              (canInstall
                ? 'Install the aquarium or bookmark this address.'
                : 'Bookmark this address or install from your browser menu if available.')
  if (label.textContent !== message) label.textContent = message
}
export async function installDesktop() {
  if (!offer || busy || installed || status !== 'ready') return
  busy = true
  const request = offer
  try {
    const result = await request.prompt()
    if (result?.outcome === 'accepted') installed = true
  } catch {
    /* A browser may withdraw an offer if the user already installed it. */
  } finally {
    if (offer === request) offer = null
    busy = false
    drawSetup()
  }
}
export function prepareDesktop() {
  if (!desktopEdition()) return
  installed = matchMedia('(display-mode: standalone)').matches
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    offer = event as Offer
    drawSetup()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    offer = null
    drawSetup()
  })
  const report = (value: typeof status) => {
    status = value
    if (value === 'ready' && location.search.includes('setup')) {
      try {
        history.replaceState(history.state, '', location.pathname + location.hash)
      } catch {
        /* Optional bookmark cleanup */
      }
    }
    drawSetup()
  }
  if (!('serviceWorker' in navigator)) {
    report('failed')
    return
  }
  const sw = navigator.serviceWorker
  let stamp = 0
  function check(worker: ServiceWorker | null) {
    if (!worker || worker !== sw.controller) return
    if (worker.state !== 'activated') {
      if (worker.state !== 'redundant')
        worker.addEventListener('statechange', () => check(sw.controller), { once: true })
      return
    }
    const id = ++stamp
    const channel = new MessageChannel()
    const cancel = setTimeout(() => {
      channel.port1.close()
      if (id === stamp) report('failed')
    }, 8000)
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(cancel)
      channel.port1.close()
      if (id === stamp) {
        const newer = data.build !== version()
        report(data.ready ? (newer ? 'updated' : 'ready') : 'failed')
      }
    }
    try {
      worker.postMessage('coral-status', [channel.port2])
    } catch {
      channel.port1.close()
      clearTimeout(cancel)
      report('failed')
    }
  }
  sw.addEventListener('controllerchange', () => check(sw.controller))
  const setup = location.search.includes('setup')
  if (sw.controller && !setup) {
    check(sw.controller)
    return
  }
  setTimeout(() => {
    if (status === 'checking') report('failed')
  }, 18000)
  // Give each desktop edition a distinct script URL within the same scope.
  // Browsers can defer a repeat update() of an unchanged URL at startup.
  // A different URL starts installing the requested edition immediately.
  const url = 'worker.js?edition=' + version()
  void sw
    .register(url, { scope: './', updateViaCache: 'none' })
    .then(async () => {
      const ready = await sw.ready
      if (!ready.installing && ready.active === sw.controller) check(ready.active)
    })
    .catch(() => {
      if (sw.controller) check(sw.controller)
      else report('failed')
    })
}
