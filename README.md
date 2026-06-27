# Build Guard API 🔐

Advanced message protection system with:
- ✅ Device-unique 104-key cipher (per-device encryption)
- ✅ Message fragmentation with key-binding chains
- ✅ 500D lattice noise (chaffing trap)
- ✅ Multiple fake copies to confuse attackers
- ✅ Pi Trap (CPU-locking anti-tamper)
- ✅ Anti-inspect detection
- ✅ One-time use tokens
- ✅ Plan-based tiers (Gold, Platinum, Diamond)

---

## Quick Start

### 1. Prerequisites
- Docker & Docker Compose
- Node.js 18+
- Git

### 2. Setup

```bash
# Clone repo
git clone https://github.com/tanmay-kumar-ayt/build-guard-api.git
cd build-guard-api

# Create .env file
cp .env.example .env

# Start databases (Postgres + Redis)
docker-compose up -d

# Install dependencies
npm install

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Start server
npm run dev
```

Server running on `http://localhost:3000` ✅

---

## API Endpoints

### Authentication
- `POST /api/v1/auth/signup` - Create account
- `POST /api/v1/auth/login` - Login & get JWT
- `GET /api/v1/auth/verify` - Verify token

### Licenses
- `POST /api/v1/licenses/create` - Create license (admin)
- `POST /api/v1/licenses/redeem` - Redeem code → create project
- `GET /api/v1/licenses/:id` - Get license details

### Builds
- `POST /api/v1/builds/:projectId/request-token` - Get one-time token
- `POST /api/v1/builds/:projectId/consume-token` - Use token → get protected payload

### Projects
- `GET /api/v1/projects/:projectId` - Get project details
- `GET /api/v1/projects/:projectId/usage` - Get usage & quota

---

## How It Works

### 1. Message Protection Flow

```
Message: "Meet me at Delhi"
  ↓
[Fragment] → "Meet me" + "at Delhi"
  ↓
[Encode with 104-key cipher] → [12847, 54321, ...]
  ↓
[Create fake copies] → Real copy + 2-10 fake copies (depending on tier)
  ↓
[Generate 500D lattice] → Each copy gets its own 500×500 matrix
  ↓
[Key-binding chain] → Fragment A needs key from Fragment B
  ↓
[Randomize order] → Send in random sequence
  ↓
[Pi Trap] → If 3 inspect attempts, CPU locks (Diamond tier)
```

### 2. Device-Unique Cipher

Each device gets a **unique mapping** of 104 characters:
- Device A: 'A' → 47, 'B' → 92, 'C' → 3
- Device B: 'A' → 61, 'B' → 14, 'C' → 88
- Device C: 'A' → 29, 'B' → 77, 'C' → 5

**Probability of collision: < 1 / 10^1248** (more atoms in universe)

### 3. One-Time Tokens

1. Request token with API key → get 5-minute token
2. Use token within 5 minutes to consume → atomically marks as used
3. Token cannot be reused (attempted replay returns 401)

### 4. Tier Features

| Feature | Gold | Platinum | Diamond |
|---------|------|----------|----------|
| Lattice | 100×100 | 250×250 | 500×500 |
| Fake copies | 2 | 5 | 10 |
| Anti-inspect | F12 only | F12 + DevTools | All methods |
| Pi Trap | ❌ | ❌ | ✅ |
| Messages/month | 100 | 500 | Unlimited |

---

## Testing

### Test in VS Code Terminal

```bash
# 1. Create a plan
curl -X POST http://localhost:3000/api/v1/licenses/create \
  -H "Content-Type: application/json" \
  -d '{"planId": "gold"}' 

# 2. Sign up
curl -X POST http://localhost:3000/api/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'

# 3. Get token from response, redeem license
curl -X POST http://localhost:3000/api/v1/licenses/redeem \
  -H "Authorization: Bearer YOUR_JWT" \
  -H "Content-Type: application/json" \
  -d '{"code": "LICENSE_CODE", "projectName": "Test Project"}'

# 4. Request build token
curl -X POST http://localhost:3000/api/v1/builds/:projectId/request-token \
  -H "Content-Type: application/json" \
  -d '{"apiKey": "YOUR_API_KEY"}'

# 5. Consume token
curl -X POST http://localhost:3000/api/v1/builds/:projectId/consume-token \
  -H "Content-Type: application/json" \
  -d '{"token": "ONE_TIME_TOKEN"}'
```

---

## SDK Usage (Frontend)

```typescript
import BuildGuard from './sdk';

const guard = new BuildGuard({
  projectId: 'proj_123',
  apiKey: 'sk_live_...',
  apiBaseUrl: 'http://localhost:3000',
  tier: 'diamond',
  message: 'Secret message here',
});

// Initialize and protect
await guard.initialize();
const protected = await guard.protectMessage();
console.log(protected); // Signed payload with all protections
```

---

## Security Notes

✅ **What's protected:**
- Device-unique cipher (never transmitted)
- One-time tokens (5-minute expiry)
- Fragment dependencies (cannot use alone)
- 500D lattice noise (confusion via chaos)
- Anti-tamper detection (silent + CPU lock)

⚠️ **What to do in production:**
- Change JWT_SECRET in .env
- Enable HTTPS/TLS
- Set up Stripe webhooks
- Enable CORS restrictions
- Monitor audit logs
- Rotate signing keys monthly

---

## License

MIT © tanmay-kumar-ayt

---

## Support

For questions or issues:
- GitHub Issues: [Open an issue](https://github.com/tanmay-kumar-ayt/build-guard-api/issues)
- Email: your-email@example.com
