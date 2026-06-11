# Unimap

Інтерактивна веб-карта університету. Монорепозиторій на **npm workspaces**.

## Структура

```
unimap/
├── apps/
│   └── api/                # NestJS backend (Fastify, nestjs-zod, DDD-lite)
└── packages/               # Спільні бібліотеки (зарезервовано на майбутнє)
```

## Стек (узгоджено з методичкою)

- **Runtime**: Node.js 20+, TypeScript strict
- **HTTP**: NestJS 11 + Fastify
- **Конфігурація**: `@nestjs/config` + Zod (fail-fast)
- **Валідація**: `nestjs-zod`
- **Тести**: Jest + `jest-mock-extended`
- **Devtools**: ESLint 9 (flat config), Prettier 3

## Швидкий старт

```bash
npm install
cp .env.example .env
npm run dev
```

Очікувано: `Fastify on http://localhost:3000`, перевірка життя `GET /api/health`.

## Команди (root)

```bash
npm run dev               # запустити apps/api у watch-режимі
npm run build             # зібрати усі workspace-и
npm run lint              # ESLint по всіх workspace-ах
npm run typecheck         # tsc --noEmit
npm run test              # Jest по всіх workspace-ах
npm run test:e2e          # e2e-тести (наразі лише apps/api)
npm run format            # Prettier write
npm run format:check      # Prettier check
```

## Архітектурний підхід

Усередині `apps/api` — feature-first з DDD-lite розкладкою для кожного модуля:

```
modules/<feature>/
├── constants/
├── controllers/    # тонкий шар (лише routing)
├── services/       # бізнес-логіка
├── dtos/           # Zod-схеми DTO
└── types/
```

Інфраструктура без бізнес-логіки живе в `apps/api/src/core/`. Спільне для модулів — у `apps/api/src/shared/`.

## Документація

- [docs/Методологія розробки Nest.pdf](../docs/Методологія%20розробки%20Nest.pdf) — обов'язковий контракт.
