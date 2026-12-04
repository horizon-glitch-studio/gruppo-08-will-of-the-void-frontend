import { createBrowserRouter } from 'react-router'
import { RequireAuth } from '@/shared/components/RequireAuth'
import { AdminLayout, AdminLoginLayout } from '../components/AdminLayout'
import { AuthLoginPage } from '../pages/AuthLoginPage'
import { CardsEditorPage } from '../pages/CardsEditorPage'
import { CardsPage } from '../pages/CardsPage'
import { DashboardPage } from '../pages/DashboardPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PacksPage } from '../pages/PacksPage'
import { ShardsPage } from '../pages/ShardsPage'

/** Routes of the /admin backoffice. Management screens require an administrator session. */
export const router = createBrowserRouter(
  [
    { element: <AdminLoginLayout />, children: [{ path: 'login', element: <AuthLoginPage /> }] },
    {
      element: <RequireAuth requiredRole="ADMIN" />,
      children: [
        {
          element: <AdminLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: 'cards', element: <CardsPage /> },
            { path: 'cards/new', element: <CardsEditorPage /> },
            { path: 'cards/:cardId', element: <CardsEditorPage /> },
            { path: 'packs', element: <PacksPage /> },
            { path: 'shards', element: <ShardsPage /> },
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ],
  { basename: '/admin' },
)
