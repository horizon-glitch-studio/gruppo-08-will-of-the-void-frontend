import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { LoadingStatus } from '@/shared/components/Loading'
import { AuthLayout } from '../layouts/AuthLayout'
import { PlatformLayout } from '../layouts/PlatformLayout'
import { RequireAuth } from '../layouts/RequireAuth'
import { ArenaBattlePage } from '../pages/ArenaBattlePage'
import { ArenaChallengesPage } from '../pages/ArenaChallengesPage'
import { ArenaFightPage } from '../pages/ArenaFightPage'
import { ArenaFriendPage } from '../pages/ArenaFriendPage'
import { ArenaHistoryPage } from '../pages/ArenaHistoryPage'
import { ArenaLeaderboardPage } from '../pages/ArenaLeaderboardPage'
import { ArenaPage } from '../pages/ArenaPage'
import { ArenaQuickPage } from '../pages/ArenaQuickPage'
import { ArenaRankedPage } from '../pages/ArenaRankedPage'
import { ArenaReplayPage } from '../pages/ArenaReplayPage'
import { AuthForgotPasswordPage } from '../pages/AuthForgotPasswordPage'
import { AuthLoginPage } from '../pages/AuthLoginPage'
import { AuthRegisterPage } from '../pages/AuthRegisterPage'
import { AuthResetPasswordPage } from '../pages/AuthResetPasswordPage'
import { AuthVerifyEmailPage } from '../pages/AuthVerifyEmailPage'
import { CommunityPage } from '../pages/CommunityPage'
import { CommunitySummonerPage } from '../pages/CommunitySummonerPage'
import { ConnectionLostPage } from '../pages/ConnectionLostPage'
import { HubPage } from '../pages/HubPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { ProfileFriendsPage } from '../pages/ProfileFriendsPage'
import { ProfilePage } from '../pages/ProfilePage'
import { SettingsPage } from '../pages/SettingsPage'
import { ShipCollectionCardPage } from '../pages/ShipCollectionCardPage'
import { ShipCollectionPage } from '../pages/ShipCollectionPage'
import { ShipDeckEditorPage } from '../pages/ShipDeckEditorPage'
import { ShipDecksPage } from '../pages/ShipDecksPage'
import { ShipPage } from '../pages/ShipPage'
import { ShipTradeDetailPage } from '../pages/ShipTradeDetailPage'
import { ShipTradeNewPage } from '../pages/ShipTradeNewPage'
import { ShipTradesPage } from '../pages/ShipTradesPage'
import { ShopHistoryPage } from '../pages/ShopHistoryPage'
import { ShopPackOpeningPage } from '../pages/ShopPackOpeningPage'
import { ShopPacksPage } from '../pages/ShopPacksPage'
import { ShopPage } from '../pages/ShopPage'
import { ShopShardsPage } from '../pages/ShopShardsPage'
import { StoryPage } from '../pages/StoryPage'
import { TutorialPage } from '../pages/TutorialPage'
import { meta } from './meta'

/** Development only: card preview and brand book with the catalog API, no session needed. Left out of the production build. */
const devRoutes: RouteObject[] = []

if (import.meta.env.DEV) {
  const DevCardsPage = lazy(() => import('../pages/DevCardsPage').then((module) => ({ default: module.DevCardsPage })))
  const DevBrandPage = lazy(() => import('../pages/DevBrandPage').then((module) => ({ default: module.DevBrandPage })))
  const devPage = (page: ReactNode, label: string) => (
    <Suspense
      fallback={
        <main className="container">
          <LoadingStatus label={label} />
        </main>
      }
    >
      {page}
    </Suspense>
  )
  devRoutes.push({ path: 'dev/cards', element: devPage(<DevCardsPage />, 'Opening the card preview…') }, { path: 'dev/brand', element: devPage(<DevBrandPage />, 'Opening the brand book…') })
}

/**
 * Router of the /play app. Paths are relative to the basename /play.
 * Each platform screen sets `handle` to its PageMeta: title, back link and hub flag come from there.
 */
export const router = createBrowserRouter(
  [
    ...devRoutes,
    {
      // Account access: reachable without a session.
      element: <AuthLayout />,
      children: [
        { path: 'login', element: <AuthLoginPage /> },
        { path: 'register', element: <AuthRegisterPage /> },
        { path: 'forgot-password', element: <AuthForgotPasswordPage /> },
        { path: 'reset-password', element: <AuthResetPasswordPage /> },
        { path: 'verify-email', element: <AuthVerifyEmailPage /> },
      ],
    },
    {
      // Platform: needs a logged-in Summoner.
      element: <RequireAuth adminRedirectAfterLogin errorScreen={(message, retry) => <ConnectionLostPage message={message} onRetry={retry} />} />,
      children: [
        {
          element: <PlatformLayout />,
          children: [
            { index: true, element: <HubPage />, handle: meta.hub },
            {
              path: 'shop',
              children: [
                { index: true, element: <ShopPage />, handle: meta.shop },
                { path: 'packs', element: <ShopPacksPage />, handle: meta.shopPacks },
                { path: 'shards', element: <ShopShardsPage />, handle: meta.shopShards },
                { path: 'openings/:openingId', element: <ShopPackOpeningPage />, handle: meta.packOpening },
                { path: 'history', element: <ShopHistoryPage />, handle: meta.shopHistory },
              ],
            },
            {
              path: 'ship',
              children: [
                { index: true, element: <ShipPage />, handle: meta.ship },
                { path: 'cards', element: <ShipCollectionPage />, handle: meta.cards },
                { path: 'cards/:cardId', element: <ShipCollectionCardPage />, handle: meta.card },
                { path: 'decks', element: <ShipDecksPage />, handle: meta.decks },
                { path: 'decks/new', element: <ShipDeckEditorPage />, handle: meta.deckNew },
                { path: 'decks/:deckId', element: <ShipDeckEditorPage />, handle: meta.deckEditor },
                { path: 'trades', element: <ShipTradesPage />, handle: meta.trades },
                { path: 'trades/new', element: <ShipTradeNewPage />, handle: meta.tradeNew },
                { path: 'trades/:tradeId', element: <ShipTradeDetailPage />, handle: meta.trade },
              ],
            },
            {
              path: 'arena',
              children: [
                { index: true, element: <ArenaPage />, handle: meta.arena },
                {
                  path: 'fight',
                  children: [
                    { index: true, element: <ArenaFightPage />, handle: meta.fight },
                    { path: 'quick', element: <ArenaQuickPage />, handle: meta.arenaQuick },
                    { path: 'ranked', element: <ArenaRankedPage />, handle: meta.arenaRanked },
                    { path: 'friend', element: <ArenaFriendPage />, handle: meta.arenaFriend },
                    { path: 'challenges', element: <ArenaChallengesPage />, handle: meta.challenges },
                  ],
                },
                { path: 'battles/:battleId', element: <ArenaBattlePage />, handle: meta.battle },
                { path: 'battles/:battleId/replay', element: <ArenaReplayPage />, handle: meta.replay },
                { path: 'history', element: <ArenaHistoryPage />, handle: meta.battleHistory },
                { path: 'leaderboard', element: <ArenaLeaderboardPage />, handle: meta.leaderboard },
              ],
            },
            { path: 'profile', element: <ProfilePage />, handle: meta.profile },
            { path: 'profile/friends', element: <ProfileFriendsPage />, handle: meta.friends },
            { path: 'community', element: <CommunityPage />, handle: meta.community },
            { path: 'summoners/:username', element: <CommunitySummonerPage />, handle: meta.summoner },
            { path: 'settings', element: <SettingsPage />, handle: meta.settings },
            { path: 'story', element: <Navigate to="1" replace /> },
            { path: 'story/:chapter', element: <StoryPage />, handle: meta.story },
            { path: 'tutorial', element: <TutorialPage />, handle: meta.tutorial },
            { path: '*', element: <NotFoundPage />, handle: meta.notFound },
          ],
        },
      ],
    },
  ],
  { basename: '/play' },
)
