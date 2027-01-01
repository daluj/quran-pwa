import { lazy, Suspense } from 'react'

// Loaded on demand: the vocabulary and the scheduler stay out of the reading app's main chunk.
const LearnPage = lazy(async () => ({ default: (await import('./LearnPage')).LearnPage }))

export function LearnRoute() {
  return (
    <Suspense>
      <LearnPage />
    </Suspense>
  )
}
