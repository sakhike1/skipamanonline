# Backend migration map (Supabase to Skipaman API)

Generated from the frontend code on this branch. It lists what the frontend still reads from Supabase and what the Skipaman API (`VITE_API_URL`, default `http://localhost:4000`) must provide.

## Already on the Skipaman API (frontend calls exist)

| Area | Calls |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| Products | `GET /products` |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/:id`, `GET /orders/lookup`, `POST /orders/:id/pay`, `POST /orders/:id/reorder` |
| Shipping | `GET /shipping/quote` |
| Cart | `POST /cart/bulk`, `DELETE /cart` |
| Favourites | `GET /favorites/ids`, `PUT /favorites/:productId`, `DELETE /favorites/:productId` |

## Still on Supabase (needs a backend endpoint before Supabase can go)

Counts are the number of call sites found in `src`.

| Supabase table / feature | Calls | Used by | Needed on the API |
|---|---|---|---|
| `orders` | 11 | admin orders, analytics, order lookup, payment success | admin list/detail/status update, analytics, order lookup (partly done) |
| `order_items`, `order_events` | 1, 2 | admin order detail, tracking | included in order detail, status history |
| `shipments` | 4 | admin orders, tracking | tracking number, courier, status |
| `product_reviews` | 6 | product page, admin reviews, review service | list, create, moderate (approve / hide) |
| `support_tickets` | 5 | support page, chat widget, admin tickets | create, list mine, admin list / reply / status |
| `notifications` | 5 | notification context, toasts | list mine, mark read, realtime or polling |
| `admin_announcements` | 2 | admin banner | list active, admin create / expire |
| `newsletter_subscribers` | 4 | footer / popup, admin subscribers | subscribe, unsubscribe, admin list / export |
| `design_requests` | 3 | design brief, design studio quote | create, admin list / status |
| `profiles`, `addresses` | 2, 1 | profile page | read / update profile, address book |
| `supabase.auth.updateUser` | 2 | settings, profile | change email / password / name |
| `supabase.auth.signInWithPassword` | 1 | one remaining login path (check admin login) | use `/auth/login` |
| `rpc lookup_order_status` | 1 | support chat order lookup | covered by `GET /orders/lookup` |
| Edge function `send-enquiry` | 1 | enquiry form | `POST /enquiries` that emails the team |

## Notes

- `server.js` in this repo is an older Express file for PayFast and email. It is not the API the frontend now uses, and it has PayFast merchant details written into it as defaults. Move them to environment variables and rotate them.
- The API source (the `skipaman-backend` the frontend comments mention) is not in this repository.
