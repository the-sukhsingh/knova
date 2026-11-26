import flagsmith from '@flagsmith/flagsmith'

let initialization: Promise<typeof flagsmith | null> | undefined
let activeIdentity: string | undefined

function getAnonymousIdentity() {
  const storageKey = 'commonroom-anonymous-id'
  let identity = window.localStorage.getItem(storageKey)
  if (!identity) {
    identity = `reader-${crypto.randomUUID()}`
    window.localStorage.setItem(storageKey, identity)
  }
  return identity
}

export function initializeFlagsmith(identity?: string) {
  if (typeof window === 'undefined') return Promise.resolve(null)
  const environmentID = import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_ID
  if (!environmentID || environmentID.includes('your-flagsmith')) return Promise.resolve(null)

  const nextIdentity = identity || getAnonymousIdentity()
  if (initialization && activeIdentity === nextIdentity) return initialization

  activeIdentity = nextIdentity
  initialization = (async () => {
    await flagsmith.init({ environmentID, enableEvents: true, cacheFlags: true })
    await flagsmith.identify(nextIdentity)
    return flagsmith
  })()
  return initialization
}

export async function trackLearningEvent(eventName: 'comprehension_passed' | 'comprehension_needs_help' | 'feedback_submitted') {
  const client = await initializeFlagsmith()
  if (client) client.trackEvent(eventName)
}

export function flushLearningEvents() {
  return flagsmith.flushEvents()
}
