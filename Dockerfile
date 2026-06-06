# Production-grade multi-stage Dockerfile for WealthAI Sprint Planner

# Stage 1: Base images
FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat openssl
COPY package*.json ./
COPY prisma ./prisma/

# Stage 2: Install dependencies
FROM base AS deps
RUN npm ci --legacy-peer-deps

# Stage 3: Development runner (for local dev inside Docker)
FROM deps AS dev
ENV NODE_ENV=development
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Stage 4: Production builder
FROM deps AS builder
COPY . .
RUN npx prisma generate
RUN npm run build

# Stage 5: Production runner
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000

# Install tsx globally in runner for running server.ts directly
RUN npm install -g tsx

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/node_modules ./node_modules

# Set permissions
RUN chown -R nextjs:nodejs /app

USER nextjs
EXPOSE 3000
CMD ["tsx", "server.ts"]
