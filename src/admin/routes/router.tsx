import { createBrowserRouter, Navigate } from 'react-router'
import { RequireAuth } from '@/shared/components/RequireAuth'
import { backofficeHref, playLoginHref } from '@/shared/site-links'
import { AdminLayout } from '../components/AdminLayout'
import { CardsEditorPage } from '../pages/CardsEditorPage'
import { CardsPage } from '../pages/CardsPage'
import { DashboardPage } from '../pages/DashboardPage'
import { EventPackPage } from '../pages/EventPackPage'
import { EventPacksPage } from '../pages/EventPacksPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PacksPage } from '../pages/PacksPage'
import { ShardsPage } from '../pages/ShardsPage'

function signInFromBackoffice(returnTo: string, roleDenied: boolean) {
  const params = new URLSearchParams({ backoffice: backofficeHref + returnTo.slice(1) })
  if (roleDenied) params.set('adminRequired', '1')
  return `${playLoginHref}?${params}`
}

/** Routes of the /admin backoffice. Management screens require an administrator session. */
export const router = createBrowserRouter(
  [
    { path: 'login', element: <Navigate to="/" replace /> },
    {
      element: <RequireAuth requiredRole="ADMIN" loginHref={signInFromBackoffice} />,
      children: [
        {
          element: <AdminLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: 'cards', element: <CardsPage /> },
            { path: 'cards/new', element: <CardsEditorPage /> },
            { path: 'cards/:cardId', element: <CardsEditorPage /> },
            { path: 'packs', element: <PacksPage /> },
            { path: 'events', element: <EventPacksPage /> },
            { path: 'events/new', element: <EventPackPage /> },
            { path: 'events/:eventId', element: <EventPackPage /> },
            { path: 'shards', element: <ShardsPage /> },
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ],
  { basename: '/admin' },
)
