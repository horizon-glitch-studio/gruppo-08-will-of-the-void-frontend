# Frontend routes and API needs

Sources:

- API contract draft and implemented routes: `gruppo-08-will-of-the-void-backend`, `api-contract-draft/`, commit `e42f93a` (16 Nov 2026).
- Rules: `gruppo-08-will-of-the-void-docs/rules/`, commit `e7c1de6` (16 Nov 2026).

All endpoints are relative to `/api/v1`.

## 1. Sitemap

| Area | Routes | Rendering |
| --- | --- | --- |
| Static site | `/`, `/lore/`, `/rulebook/`, `/rulebook/glossary/`, `/about/`, `/support/`, `/privacy/`, `/terms/`, `/cookies/`, `/404.html` | Plain HTML, indexed |
| Game platform | `/play/*` | React app, login required except the auth screens |
| Backoffice | `/admin/*` | React app, `ADMIN` role |

## 2. Shared by every `/play` screen

| Element | Data | Endpoint | Notes |
| --- | --- | --- | --- |
| Session | access and refresh token | `POST /auth/refresh`, `POST /auth/logout` | Access token lasts 900 s: refresh on `401 TOKEN_INVALID`, then retry once. |
| Top bar | `shardBalance`, `trophies`, `league`, `avatar`, `username` | `GET /users/me` | Refetch after any action that changes Shards or Trophies. |
| Avatars | preset avatars: `key`, `imageUrl` (square `.webp`, widths 96 to 640) | `GET /avatars` | Public. Profiles carry only the key: the list is loaded once per visit and shared by every avatar on screen. |
| Avatar of another Summoner | `avatar` (key or null) | in the response that lists the Summoner (G15); else `GET /users/{username}` | The lookup is left for the Summoner of a new trade (`recipient-cards` has no profile): one request per Summoner, kept for the visit. Replays carry the avatar of when the match was played; older replays have null. |
| Notification badge | unread count | `GET /users/me/notifications/unread-count` | Poll every 30 s while the app is open (contract). |
| Daily and comeback bonus | `dailyBonus`, `comebackBonus` | response of `POST /auth/login` | Shown once after login. |
| Errors | `code`, `fieldErrors`, `details` | every endpoint | The UI chooses the text from `code`; `message` is never shown. |

## 3. Static site

No login needed.

| Route | Data shown | Endpoint | Notes |
| --- | --- | --- | --- |
| `/` home, season box | season number and end date; active event pack: name, dates, Wanderer cards | **gap** (G1) | If the call fails, the static text stays. |
| `/` home, card showcase | a few cards: name, faction, rarity, ATK, DEF, image | `GET /cards` | Could also be read at build time. |
| `/rulebook/`, `/rulebook/glossary/` | factions, rarities, advantages, deck rules | `GET /game-data` | Optional: read at build time to keep numbers in sync with the server. |
| other static pages | – | – | No API. |

## 4. Game platform `/play`

Every `/play` route needs login, except Account access.

### Account access

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/play/login` | – | log in with username or email | `POST /auth/login`, `GET /users/me` | The current profile determines access. Accounts with role `ADMIN` continue to the requested backoffice page or `/admin/`. Errors: `INVALID_CREDENTIALS`. |
| `/play/register` | – | create account; time zone read from the browser (`UTC` becomes `Etc/UTC`: the backend accepts only names with a region); optional invite code | `POST /auth/register` | Errors: `USERNAME_ALREADY_USED`, `EMAIL_ALREADY_USED`, `INVITE_CODE_INVALID`, `fieldErrors`. Starter deck and registration bonus are given by the server. |
| `/play/forgot-password` | – | ask for a reset link | `POST /auth/forgot-password` | Always 202: same message whether the email exists or not. |
| `/play/reset-password?token=` | – | choose a new password | `POST /auth/reset-password` | Email link: `{APP_FRONTEND_URL}/reset-password?token=`, where `APP_FRONTEND_URL` ends with `/play`. |
| `/play/verify-email?token=` | result | verify email | `POST /auth/verify-email` | Email link: `{APP_FRONTEND_URL}/verify-email?token=`, where `APP_FRONTEND_URL` ends with `/play`. |

### Home hub

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/play` | top bar; pending challenges and trades as badges on Arena and Ship (TBD: today only on the area menus) | open Story and Tutorial | `GET /users/me`, `GET /users/me/notifications/unread-count` | Tutorial is client-side. |

### Shop and packs

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/play/shop` | menu: Packs, Shards, History | open a section | – | Area menu (`AreaMenu`) on the starry sky of the hub. |
| `/play/shop/packs` | Shard balance; packs on sale: name, kind, cost, event dates, odds per slot, guarantees, event Wanderer cards | buy and open a pack | `GET /packs`, `POST /packs/{packTypeId}/open` | `INSUFFICIENT_SHARDS` carries `shardBalance` and `shardCost`. `Idempotency-Key` is not implemented: disable the button while the request is running, or a double click buys two packs. |
| `/play/shop/openings/{openingId}` | the 5 cards, `isNew`, `expiresAt` for Wanderers, guarantee used, new balance | back to Packs | response of `open`; reload with `GET /users/me/pack-openings/{openingId}` | Full-screen route drawn as a layer over the Shop, with the opening animation. A reload keeps the result. |
| `/play/shop/history` | past openings; **Shard transactions** tab: reason and amount | switch tab; load more | `GET /users/me/pack-openings`, `GET /users/me/shard-transactions` | Paginated, newest first: Load more appends the next page. The tab is in the URL (`tab=shards`). |
| `/play/shop/shards` | Shard balance; how to earn Shards | – | `GET /users/me` | Shards cannot be bought yet: the purchase comes here from month 13 of the product plan. The bonus amounts are not shown, no endpoint returns them. |

### Ship: cards, decks, trades

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/play/ship` | menu: Cards, Decks, Trades; trades waiting for an answer as a badge | open a section | `GET /trades?direction=incoming&status=PENDING&size=1` (`totalItems`) | Area menu (`AreaMenu`). |
| `/play/ship/cards` | collection: card, quantity, `expiresAt` (Wanderer time left); **Archive** tab: departed Wanderers with departure date | search by name, filter by faction and rarity, sort by faction (default), arrival, rarity or copies; switch tab | `GET /users/me/collection` (every page), `GET /users/me/archive`, `GET /game-data` | The Cards tab loads the whole collection once, then searches, filters, sorts and paginates in the browser. Only `availableInDeck` goes to the backend, which decides which cards are playable. Every choice is in the URL (`?q=`, `factionId`, `rarityId`, `sort`, `page`, `tab=archive`) so a view can be linked. The Archive is paginated by the backend. |
| `/play/ship/cards?tab=catalog` | active card catalog for `ADMIN`, the default Ship card tab for that role | search, filter, sort, open card details | `GET /cards` (every page), `GET /game-data` | `Owned cards` remains available to administrators. |
| `/play/ship/cards/{cardId}` | card details, with quantity and dates for owned cards | – | `GET /users/me/collection/{cardId}`, `GET /cards/{cardId}` in the admin catalog | `?tab=catalog` selects catalog details for `ADMIN`. |
| `/play/ship/decks` | decks: name, status, `totalCards`, `isDefenseDeck`, `validationErrors` | set or remove defense deck, delete | `GET /users/me/decks`, `PUT`/`DELETE /users/me/decks/{deckId}/defense`, `DELETE /users/me/decks/{deckId}` | Max 20 decks (`DECK_LIMIT_REACHED`). `DEFENSE_DECK_INVALID` if the deck is not `VALID`. |
| `/play/ship/decks/new`, `/play/ship/decks/{deckId}` | deck editor: cards in deck, collection to add from, live status | save, validate while editing | `POST /users/me/decks`, `GET`/`PUT /users/me/decks/{deckId}`, `POST /users/me/decks/validate`, `GET /users/me/collection?availableInDeck=true` | Invalid decks can be saved as drafts. `validationErrors` gives code, limit and actual value per rule. |
| `/play/ship/trades` | trades, pending first in each page: other player with avatar, cards on each side, status, time left before `expiresAt` | accept, reject, cancel | `GET /trades?direction=&status=`, `POST /trades/{id}/accept`, `/reject`, `/cancel` | `TRADE_FAILED`, `TRADE_MIN_COLLECTION`, `TRADE_NOT_PENDING` (status in `details.status`), `EMAIL_NOT_VERIFIED`. |
| `/play/ship/trades/new?to={username}` | the other player with avatar (from `GET /users/{username}`); my tradeable cards, with a switch for the ones they don't own; their tradeable cards, with a switch for the ones I don't own | propose a trade | `GET /trades/recipient-cards?username=`, `GET /users/me/collection`, `POST /trades` | `TRADE_ALREADY_PENDING`: one pending trade per pair of players. |
| `/play/ship/trades/{tradeId}` | one trade, the other player with avatar | as above | `GET /trades/{tradeId}` | |

### Arena

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/play/arena` | menu: Fight, Leaderboard, Battle history; challenges received as a badge on Fight | open a section | `GET /users/me` (`pendingChallengesReceived`) | Area menu (`AreaMenu`). |
| `/play/arena/fight` | modes Ranked, Quick, Friend; Challenges with the received ones as a badge; shield until | choose a mode | `GET /users/me` (`pendingChallengesReceived`, `protectedUntil`) | No request of its own. The mode screens choose the deck and check it; Ranked also checks the defense deck. |
| `/play/arena/fight/quick`, `/play/arena/fight/ranked` | 5 opponents: username, avatar, trophies, Orbit, already attacked; refresh cooldown | refresh list, attack with a chosen deck | `GET /matchmaking/opponents?mode=`, `POST /matchmaking/opponents/refresh`, `POST /matchmaking/opponents/{opponentId}/battle` | **gap** (G4). Errors: `OPPONENT_ALREADY_ATTACKED`, `ATTACK_LIMIT_REACHED` (`details.limit`), `OPPONENT_SHIELDED`, `OPPONENT_NOT_IN_LIST`, `OPPONENT_NOT_AVAILABLE`, `BATTLE_ALREADY_PENDING` (Quick: a challenge already waits for that opponent), `DEFENSE_DECK_REQUIRED`, `MATCHMAKING_COOLDOWN`, `DECK_INVALID`. |
| `/play/arena/fight/friend` | friends: avatar, username, trophies | challenge a friend with a chosen deck | `GET /friends`, `POST /battles/friend` | 201 `PLAYED` (instant) or `PENDING` (challenge). |
| `/play/arena/fight/challenges` | pending challenges received and sent: other player with avatar, mode, expiry | accept with a deck, reject, cancel | **gap** (G3) for the list; `POST /battles/{id}/accept`, `/reject`, `/cancel` | |
| `/play/arena/battles/{battleId}` | result: both players with avatar, winner, final Energy, Trophy change | rematch (Friend, Quick) | `GET /battles/{battleId}`, `GET /battles/{battleId}/result`, `POST /battles/{battleId}/rematch` | **gap** (G7). |
| `/play/arena/battles/{battleId}/replay` | both players with avatar, both decks, every clash and round: cards, ATK, DEF, advantage, Energy; at the end the result as on the battle screen | play, pause, step | `GET /battles/{battleId}/replay` | **gap** (G7). Replays last 90 days: show a message when expired. |
| `/play/arena/history` | completed battles: mode, opponent with avatar, outcome, date, Energy and Trophy change | filter by mode and outcome, open a saved result or Summoner | `GET /users/me/battles?status=PLAYED` | Paginated, newest first. |
| `/play/arena/leaderboard` | current season, rewards, global or per-Orbit ranking | switch Orbit, open a Summoner profile | `GET /leaderboard?orbit=`, `GET /seasons/current` | Paginated. Equal Trophy totals share a position. See G8 for the current player’s rank outside the page. |

### Profile, community, settings, notifications

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/play/profile` | own profile as others see it: avatar, username, trophies, Orbit, stats with a link to the battle history; plus invite code, email verification status, who invited you, the Summoners you invited with their steps to the invite bonus | change avatar (pencil on the avatar, then a dialog), resend verification email | `GET /users/me`, `PATCH /users/me` (`avatar`), `GET /avatars`, `POST /auth/resend-verification`, `GET /users/me/invites` | |
| `/play/profile/friends` | requests received; friends with trophies and date, out of 100; requests sent | accept, reject, remove, cancel | `GET /friends`, `GET /friend-requests?direction=`, `POST /friend-requests/{id}/accept`, `/reject`, `DELETE /friends/{id}` | Max 100 friends, 10 sent requests. |
| `/play/community` | search results: username, avatar, trophies, Orbit | search Summoners by name, open a profile | **gap** (G14) | Today only exact-username lookup exists (`GET /users/{username}`). |
| `/play/summoners/{username}` | public profile: avatar, trophies, Orbit, stats; friendship status | send friend request, challenge, propose trade | `GET /users/{username}`, `GET /friends` and `GET /friend-requests` (no direct lookup of the status), `POST /friend-requests`, `POST /battles/friend`, link to `/play/ship/trades/new?to=` | Reached from leaderboard, opponent list, friends, notifications, community. `PLAYER_NOT_FOUND` for deleted accounts. |
| `/play/settings` | one page in sections: Accessibility (reduce motion, reduce transparency, text labels), Time zone, Security (change password), Account (log out, delete account) | each switch saves on change; time zone and password have their own button; deletion in a modal with the password | `GET`/`PATCH /users/me/settings`, `PATCH /users/me` (`timezone`), `PUT /users/me/password`, `DELETE /users/me` | No nested routes: sections are anchors (`#accessibility`, `#time-zone`, `#security`, `#account`). `TIMEZONE_CHANGE_TOO_SOON`. A wrong password (`INVALID_CREDENTIALS`) is shown on the password field. The password change revokes every refresh token: the page logs in again with the new password, in the same session. Username and email cannot change in v1. |
| notifications panel | last 20 notifications by type, read state, unread count | load more, mark read, mark all as read, delete; each item opens the related screen | `GET /users/me/notifications`, `PATCH /users/me/notifications/{id}`, `POST /users/me/notifications/read-all`, `DELETE /users/me/notifications/{id}` | In the account drawer, with the account links. No dedicated page in the MVP. Notifications carry only ids: details come from the related route. |
| `/play/*` unknown | – | – | – | 404 screen in the Void's voice. |

## 5. Backoffice `/admin`

The backoffice uses the Play account API and verifies the session through `GET /users/me` before rendering protected routes. The backend reserves `/api/v1/backoffice/**` for the `ADMIN` role. See the [backend backoffice contract](https://github.com/horizon-glitch-studio/gruppo-08-will-of-the-void-backend/blob/main/api-contract-draft/07-backoffice.md).

| Route | Data shown | Actions | Endpoints | Notes |
| --- | --- | --- | --- | --- |
| `/admin/login` | – | open the backoffice | `GET /users/me` when a session exists | Legacy URL. The backoffice sends guests to `/play/login`. |
| `/admin` | active and inactive card counts, links to administration tools | open a section | `GET /backoffice/cards` | Counts come from the API pagination metadata. |
| `/admin/cards` | all cards, active and inactive; ATK share and faction balance | search, filter, sort, open an editor | `GET /backoffice/cards`, `GET /backoffice/factions/{id}/balance`, `GET /game-data` | |
| `/admin/cards/new`, `/admin/cards/{cardId}` | live card preview and server validation | create, edit, activate, deactivate | `GET /backoffice/cards/{id}`, `POST /backoffice/cards`, `PUT /backoffice/cards/{id}`, `POST /backoffice/cards/validate`, `PUT`/`DELETE /backoffice/cards/{id}/active` | Artwork comes from existing backend assets. Faction and rarity are fixed after creation. |
| `/admin/packs` | packs on sale, prices, drop rates, guarantees and event cards | review the current shop | `GET /packs` | Read-only. |
| `/admin/events` | event packs, status, UTC schedules, prices and packs opened | filter by status and browse event history | `GET /backoffice/event-packs` | |
| `/admin/events/new`, `/admin/events/{id}` | event details, Wanderers and drop rates | schedule, edit, cancel or end a sale | `GET`/`PUT`/`DELETE /backoffice/event-packs/{id}`, `POST /backoffice/event-packs`, `GET /cards` | A sale in progress allows changes to its end time. |
| `/admin/shards` | recipient and amount, updated Shard balance | look up a Summoner and confirm a grant | `GET /users/{username}`, `POST /backoffice/players/{username}/shards` | Credits are recorded in the Summoner's transaction history. |

## 6. Gaps for the API contract

- **G1 Public season and event.** The home page needs, without login, the current season (number, end date) and the active event pack (name, dates, Wanderer cards). Today `GET /seasons/current` and `GET /packs` require login. Proposal: make `GET /seasons/current` public and add a public `GET /events/current`.
- **G3 Pending challenges.** Partly solved: `GET /users/me` has `pendingChallengesReceived` (count). There is still no way to list only the received ones. Proposal: `GET /users/me/battles?status=PENDING&direction=incoming|outgoing`.
- **G4 Opponent list.** Define the entry fields (opponent id, username, avatar, trophies, Orbit, already attacked), whether `refresh` takes `mode`, and the seconds left before the next refresh.
- **G5 Avatars.** Solved: `GET /avatars`, public, gives `key` and `imageUrl` of each preset avatar; `PATCH /users/me` sets `avatar` with a key, removes it with `null`, leaves it as it is when the field is missing.
- **G6 Event pack management.** Solved with the backoffice event pack routes listed above.
- **G7 Result and replay.** Define the response of `GET /battles/{id}`, `/result` and `/replay`: participants, decks, every clash and round with cards, ATK, effective ATK, DEF before and after, advantage, Energy gained; final Energy, outcome, Trophy change; the error when a replay is past 90 days.
- **G8 Leaderboard.** The API returns position, username, avatar, Trophies and Orbit per entry. A dedicated lookup is still needed for the current Summoner’s position outside the loaded page.
- **G9 Season.** Define the fields of `GET /seasons/current` (number, start, end).
- **G10 Friends.** Solved: items have friendship id, player id, username, avatar, trophies and date (backend `FriendshipResponses`).
- **G11 Trade proposal.** Solved: `GET /trades/recipient-cards?username=` lists the tradeable cards of the other player.
- **G12 Card images.** Solved: the backend serves `<imageUrl>-320w.webp`, `-640w.webp` and `-848w.webp` from its own host, public; `imageAlt` is the alt text (API contract, cards). See `cardImage()`.
- **G13 Collection search.** `GET /cards` has `search` by name, `GET /users/me/collection` does not. Workaround: the collection screen and the deck editor load the whole collection, 100 cards per page (one request while the catalog stays under 100 cards), and search by name in the browser; the collection screen also filters, sorts and paginates there. Only `availableInDeck` still goes to the backend, which decides which cards are playable. Proposal: `search` on `GET /users/me/collection`, so a large collection does not have to load whole.
- **G14 Summoner search.** The community page needs a search by partial username (paginated, active accounts only).
- **G15 Avatar of the other Summoner.** Solved (backend PR #94): `avatar` (the key, or null) in the players of battles and trades (`PlayerRef`), in the invites, as `invitedByAvatar` in `GET /users/me` and in `players` of the replay document.

## 7. Ideas for after the MVP

- **Trade showcase / wishlist.** On the public profile, a Summoner can show the cards they want and the cards they offer; their decks stay private. Needs a new rule in `trades.md` and new endpoints.
- **Trade auctions.** Alternative to direct proposals. Out of scope for now.
