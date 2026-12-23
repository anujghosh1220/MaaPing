# MaaPing — Private Two-Way Family Alert System

**Always one tap away.**

MaaPing is a private two-way emergency communication and alert application for a mother and her son. The mother can send alerts with one tap (no login required), and the son receives them in real-time on his dashboard via polling.

## Architecture

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React
- **Backend**: Vercel Serverless Functions (TypeScript)
- **Storage**: Upstash Redis (REST API) — single source of truth for all data
- **Authentication**: Custom fixed-credential auth with signed HTTP-only session cookies
- **Real-time**: API polling (every 2 seconds) with visibility detection
- **PWA**: Service worker, manifest, offline fallback

## Project Structure

```
maaping/
├── api/
│   ├── _lib/
│   │   ├── redis.ts       # Upstash Redis client + key constants
│   │   ├── auth.ts        # Crypto helpers + validation
│   │   └── session.ts     # Session management + rate limiting
│   ├── auth/
│   │   ├── login.ts       # POST - admin login
│   │   ├── logout.ts      # POST - admin logout
│   │   └── session.ts     # GET - session verification
│   ├── health.ts          # GET - health check
│   ├── alerts.ts          # POST (Mom creates alert), GET (admin history)
│   ├── alerts/
│   │   ├── status.ts      # GET (Mom polls status)
│   │   └── [id].ts        # PATCH (admin updates alert)
├── public/
│   ├── icons/
│   ├── manifest.json
│   ├── service-worker.js
│   └── offline.html
├── src/
│   ├── components/
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── usePollingAlerts.ts
│   │   ├── useAlarm.ts
│   │   ├── useNotifications.ts
│   │   ├── useMomStatus.ts
│   │   └── useVibration.ts
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── HistoryPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── MomPage.tsx
│   │   └── SettingsPage.tsx
│   ├── services/
│   │   └── api.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .gitignore
├── package.json
├── vercel.json
├── vitest.config.ts
└── README.md
```

## Environment Variables

Create a `.env.local` file from `.env.example`:

```env
# Upstash Redis (server-side only)
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token

# Custom Authentication (server-side only)
ADMIN_USERNAME=anuj
ADMIN_PASSWORD=CHANGE_THIS_TO_MY_PRIVATE_PASSWORD
SESSION_SECRET=GENERATE_A_LONG_RANDOM_SECRET_AT_LEAST_32_CHARS
SESSION_DURATION_HOURS=168

# Mom's Private Access Token (server-side only)
MOM_ACCESS_TOKEN=GENERATE_A_32_BYTE_RANDOM_TOKEN_HEX

# Frontend (Vite)
VITE_APP_URL=http://localhost:5173
```

**Security rules:**
- Never put `ADMIN_PASSWORD`, `SESSION_SECRET`, `MOM_ACCESS_TOKEN`, or Upstash credentials in `VITE_` variables
- Never commit `.env.local` to git (it's in `.gitignore`)
- `VITE_APP_URL` is the only frontend-safe variable

## Setup Instructions

### 1. Create Upstash Redis Database

1. Go to [https://upstash.com](https://upstash.com) and create a free account
2. Create a new Redis database (Free tier: 10,000 commands/day, 256 MB storage)
3. Copy the **REST URL** and **REST Token** from the database details page
4. Add them to your `.env.local` as `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

### 2. Generate Mom's Private Access Token

Run this command to generate a cryptographically secure token:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and set it as `MOM_ACCESS_TOKEN` in your `.env.local`.

### 3. Set Admin Login Credentials

In `.env.local`, set:

```env
ADMIN_USERNAME=anuj
ADMIN_PASSWORD=your_private_password_here
SESSION_SECRET=a_long_random_secret_string_at_least_32_characters
```

### 4. Local Development

Two terminals are required — one for the API server and one for the Vite frontend:

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your credentials
```

**Terminal 1 — API server (port 3000):**
```bash
npm run dev:api
```

**Terminal 2 — Frontend (port 5173):**
```bash
npm run dev
```

- Son's dashboard: http://localhost:5173/login
- Mom's interface: http://localhost:5173/mom#YOUR_TOKEN

### 5. Generate Mom's Private Link

Mom's private link follows this format:

```
https://your-app.vercel.app/mom#YOUR_ACCESS_TOKEN
```

Replace `YOUR_ACCESS_TOKEN` with the token you generated. The token is in the URL fragment (`#`) so it is never transmitted to the server in HTTP requests.

## Vercel Deployment

1. Push your code to a GitHub repository
2. Connect the repository to Vercel
3. Add environment variables in Vercel Dashboard (all except `VITE_APP_URL` are server-side):
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `SESSION_SECRET`
   - `SESSION_DURATION_HOURS`
   - `MOM_ACCESS_TOKEN`
   - `VITE_APP_URL` (your Vercel URL)
4. Deploy

The `vercel.json` configures API routing:
- `/api/auth/login` → POST (admin login)
- `/api/auth/logout` → POST (admin logout)
- `/api/auth/session` → GET (session verification)
- `/api/health` → GET (health check)
- `/api/alerts` → POST (Mom creates alert) / GET (admin history)
- `/api/alerts/status` → GET (Mom checks status)
- `/api/alerts/[id]` → PATCH (admin updates alert)

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | None | Health check |
| POST | `/api/auth/login` | None | Admin login (sets session cookie) |
| POST | `/api/auth/logout` | Session | Admin logout |
| GET | `/api/auth/session` | Session | Verify session |
| POST | `/api/alerts` | Mom token | Create a new alert |
| GET | `/api/alerts/status` | Mom token | Get latest alert status |
| GET | `/api/alerts` | Admin session | Get paginated alert history |
| PATCH | `/api/alerts/[id]` | Admin session | Update alert (acknowledge, respond, resolve) |

## Security

- Admin credentials are read only by server-side code
- Session is stored in an HTTP-only, Secure, SameSite=Strict cookie
- Session signing uses `iron-session` with a secret key
- Login rate limiting (30 requests per minute per IP) via Redis
- Mom token validated with timing-safe comparison
- Mom's token is in the URL fragment (`#`), never sent in query parameters or logged
- No Supabase, no third-party auth, no third-party notification services
- All data persisted in Upstash Redis

## Testing

```bash
npm run typecheck   # TypeScript type checking
npm run lint        # ESLint
npm run test        # Vitest unit tests
npm run build       # Production build
```

## End-to-End Testing Checklist

### Setup
- [ ] Upstash Redis database created (free tier)
- [ ] `.env.local` configured with all credentials
- [ ] Mom's access token generated (32+ random bytes hex)
- [ ] Admin username/password configured

### Mother Interface Tests
- [ ] Open Mom's private link (no login required)
- [ ] Tap "NEED ANUJ" — alert sent confirmation appears
- [ ] Tap "COME HERE" — alert sent
- [ ] Tap "CALL ME" — alert sent
- [ ] Tap "I'M OKAY" — status update sent
- [ ] Connection status shows "Online" when server reachable
- [ ] Offline mode shows clear failure warning
- [ ] Install PWA on mobile home screen

### Son Dashboard Tests
- [ ] Log in with admin credentials
- [ ] Enable sound and notifications after login
- [ ] New alert appears within ~2 seconds (polling)
- [ ] Sound alarm plays on urgent alert
- [ ] Vibration triggers on urgent alert
- [ ] Browser notification appears (if permission granted)
- [ ] Tap "ACKNOWLEDGE" — alarm stops, Mom sees acknowledgment
- [ ] Tap "I'M COMING" — status updates
- [ ] Tap "CALLING YOU NOW" — status updates
- [ ] Tap "I'VE SEEN THIS" — alert acknowledged
- [ ] Alert history shows all alerts
- [ ] Filter history by status works
- [ ] Logout works correctly

## Free Tier Limits

- **Upstash Redis Free**: 10,000 commands/day, 256 MB data — sufficient for this personal app
- **Vercel Free**: 100 GB bandwidth, unlimited hobby deployments
- No paid services required

## License

MIT
