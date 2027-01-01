import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { DailyPage } from '../features/daily/DailyPage'
import { LearnRoute } from '../features/learn/LearnRoute'
import { ExplorePage } from '../features/explore/ExplorePage'
import { ListDetailPage } from '../features/lists/ListDetailPage'
import { PrayersPage } from '../features/prayers/PrayersPage'
import { QuranPage } from '../features/quran/QuranPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { RootLayout } from './RootLayout'

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <Navigate to="/quran" replace /> },
      // One route for /quran, /quran/:surah and /quran/:surah/:ayah so the feed
      // stays mounted when jumping between verses.
      { path: 'quran/:surah?/:ayah?', element: <QuranPage /> },
      { path: 'prayers', element: <PrayersPage /> },
      { path: 'prayers/:listId', element: <ListDetailPage type="prayer" key="prayer" /> },
      { path: 'daily', element: <DailyPage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'explore/collections/:listId', element: <ListDetailPage type="collection" key="collection" /> },
      { path: 'settings', element: <SettingsPage /> },
      {
        path: 'learn',
        element: <LearnRoute />,
      },
      { path: '*', element: <Navigate to="/quran" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
