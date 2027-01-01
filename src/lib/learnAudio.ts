/** Cache Storage cache with the Learn words' audio, apart from surah downloads so removing one keeps these. */
export const LEARN_CACHE = 'learn-audio'

/** Save the files not saved yet. Stops quietly at the first failure (e.g. offline); the next visit retries. */
export async function saveLearnAudio(urls: string[]): Promise<void> {
  if (typeof caches === 'undefined') return
  try {
    const cache = await caches.open(LEARN_CACHE)
    for (const url of urls) {
      if (await cache.match(url)) continue
      // `no-store` keeps these requests out of the on-demand cache's route.
      const response = await fetch(url, { cache: 'no-store' })
      if (!response.ok) return
      await cache.put(url, response)
    }
  } catch {
    // Offline or out of space: the words still play from the network.
  }
}
