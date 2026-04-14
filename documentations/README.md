# Agent360 API documentation

OpenAPI JSON files in this folder can be opened in [Swagger UI](https://swagger.io/tools/swagger-ui/) or imported into Postman.

| File | Description |
|------|-------------|
| [customer-facing-api.json](./customer-facing-api.json) | **Mobile customer app** — base URL path `/api/v1/customer-facer` (see `app.js`). |
| [agent-authentication.json](./agent-authentication.json) | Backoffice / company registration, agent auth, tenant-scoped **agent** customers & transactions. |
| [auth.json](./auth.json) | Legacy / alternate auth overview. |
| [backoffice-portal.json](./backoffice-portal.json) | Backoffice portal retrieval + KPI + ledger (GL + pump in/out). |
| [customers.json](./customers.json) | Customer-related reference (if present). |
| [transactions.json](./transactions.json) | Transaction API reference (if present). |
| [overview.json](./overview.json) | High-level API overview. |

## Customer app base URL

- Local: `http://localhost:3091/api/v1/customer-facer`
- Example: `POST .../auth/sign-in` with JSON body `{ "tenancy", "phone", "password" }`.

### Customer-facing endpoint matrix

| Area | Method | Path | `Authorization: Bearer` (customer JWT) |
|------|--------|------|----------------------------------------|
| Tenancies | `GET` | `/tenancies` | No |
| Agents per tenant | `GET` | `/tenancies/{tenancyValue}/agents` | No |
| Sign in | `POST` | `/auth/sign-in` | No |
| Sign up | `POST` | `/auth/sign-up` | No |
| Refresh | `POST` | `/auth/refresh` | No (body: `refreshToken`) |
| Sign out | `POST` | `/auth/sign-out` | Yes (best-effort; always 200) |
| Current user | `GET` | `/users/me` | Yes |
| Update profile | `POST` | `/users/profile` | Yes |
| Load settings | `GET` | `/settings` | Yes |
| Accounts | `GET` | `/accounts` | Yes |
| Recent tx | `GET` | `/transactions/recent` | Yes |
| Account tx | `GET` | `/accounts/transactions` | Yes |
| 2FA OTP | `POST` | `/2fa/send-otp`, `/2fa/verify-otp` | No |
| KYC selfie | `POST` | `/kyc/selfie` | No — body: `tenancy`, `phone`, `image` |
| Support chat | `POST` | `/support/chat/session` | No — body: `tenancy`, `phone`; optional `topic`, `initialMessage` or `message`, `channel` |
| Notification prefs | `POST` | `/settings/notifications` | Yes |
| Security prefs | `POST` | `/settings/security` | Yes |
| Change password | `POST` | `/auth/change-password` | Yes |
| My agent | `GET` | `/agents/me` | Yes |
| Credit score | `GET` | `/credit-score` | Yes |
| Notifications | `GET` | `/notifications` | Yes |
| Mark read / all | `POST` | `/notifications/read`, `/notifications/read-all` | Yes |
| Forgot password | `POST` | `/auth/forgot-password`, `/auth/forgot-password/verify-otp`, `/auth/reset-password` | No |

## Agent / backoffice base URL

- Typical prefix: `/api/v1/backoffice/...`, `/api/v1/customers`, `/api/v1/transactions` (see `app.js`).

## Environment variables (customer JWT)

- `CUSTOMER_JWT_EXPIRES_IN` — access token TTL (default `24h`).
- `CUSTOMER_JWT_AUDIENCE` — JWT `aud` claim (default `agent360-customers`).
- `CUSTOMER_JWT_REFRESH_EXPIRES_IN` / `CUSTOMER_JWT_REFRESH_AUDIENCE` — refresh token settings.
