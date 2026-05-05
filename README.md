# nestjs-auth-jwt-rs256

NestJS API with JWT authentication using **RS256** (asymmetric keys), Prisma + PostgreSQL, Zod validation, and isolated end-to-end tests.

Built as a study project to practice the auth fundamentals expected in a senior backend role: asymmetric token signing, type-safe environment validation, request-body validation through pipes, and e2e tests that don't pollute each other.

## Stack

- **NestJS 11** — modular framework, DI container
- **Prisma 6** + **PostgreSQL** — typed ORM, real DB
- **JWT (RS256)** — asymmetric signing via `@nestjs/jwt` + `@nestjs/passport`
- **Zod** — runtime validation for env and request bodies
- **bcryptjs** — password hashing
- **Vitest** + **supertest** — unit + e2e tests
- **Docker Compose** — local Postgres

## Why RS256 over HS256

HS256 uses a single shared secret — anyone who can verify a token can also forge one. RS256 splits that: the **private key signs**, the **public key verifies**. Other services (gateways, downstream APIs) can validate tokens with the public key alone, with no power to mint new ones.

For a learning project this is overkill. For a real microservice topology it's the default.

## Architecture notes

- **Env validation at boot** (`src/env.ts`): Zod schema parses `process.env` via `ConfigModule.forRoot({ validate })`. Missing or malformed vars → app refuses to start.
- **Typed config access**: `ConfigService<Env, true>` propagates the schema's types to `.get(key, { infer: true })`, so a typo in a key name is a compile error.
- **Keys as base64 in env**: PEM keys are stored base64-encoded in `.env`, decoded at boot via `Buffer.from(key, 'base64')`. Avoids newline-escaping pain in `.env` files.
- **Validation pipe**: a custom `ZodValidationPipe` runs Zod against request bodies; failures return 400 with a structured error.
- **Auth guard**: routes opt into auth via `@UseGuards(JwtAuthGuard)`; the `@CurrentUser()` decorator pulls the parsed JWT payload into the handler.

## Project structure

```
src/
  auth/              JWT module, strategy, guard, current-user decorator
  controllers/       create-account, authenticate, create-question, fetch-recent-questions
  pipes/             Zod validation pipe
  prisma/            Prisma service (singleton wrapper around PrismaClient)
  env.ts             Zod env schema + Env type
  app.module.ts
  main.ts
prisma/
  schema.prisma      User, Question models
  migrations/
test/
  setup-e2e.ts       Per-run isolated Postgres schema
```

## Getting started

```bash
pnpm install

# 1. Spin up Postgres
docker compose up -d

# 2. Generate RSA keys
openssl genrsa -out private_key.pem 2048
openssl rsa -in private_key.pem -pubout -out public_key.pem

# 3. Copy env template, fill in the keys (base64-encoded)
cp .env.example .env
# JWT_PRIVATE_KEY=$(base64 -w 0 private_key.pem)
# JWT_PUBLIC_KEY=$(base64 -w 0 public_key.pem)

# 4. Run migrations
pnpm prisma migrate dev

# 5. Start the API
pnpm start:dev
```

API listens on `PORT` from `.env` (default 3333).

## Endpoints

| Method | Path                | Auth | Description                       |
|--------|---------------------|------|-----------------------------------|
| POST   | `/accounts`         | —    | Create user (name, email, password) |
| POST   | `/sessions`         | —    | Authenticate, returns `accessToken` |
| POST   | `/questions`        | JWT  | Create question                   |
| GET    | `/questions`        | JWT  | List recent questions (paginated) |

## Tests

```bash
pnpm test          # unit
pnpm test:e2e      # end-to-end against real Postgres
```

### How e2e isolation works

Each e2e run generates a UUID, creates a fresh Postgres schema with that UUID as the name, runs `prisma migrate deploy` against it, and drops the schema in `afterAll`. The `DATABASE_URL` env var is rewritten to point at the unique schema **before** Nest boots, so the app's Prisma client connects there.

This way runs can't pollute each other — a user created in one run doesn't make the next run hit a 409 conflict.

## Status

Study project. Not deployed. Built to internalize NestJS fundamentals (DI, modules, guards, pipes, interceptors) and modern auth patterns before tackling a larger webhook ingestion project.
