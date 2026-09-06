# Multi-stage build supaya image final kecil (tidak ikut bawa devDependencies & source mentah)

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
# Yang ikut tersalin di sini dibatasi oleh .dockerignore di root project --
# terutama supaya .env.local (berisi API key asli) TIDAK pernah masuk ke image.
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Next.js butuh env NEXT_PUBLIC_* saat BUILD TIME (bukan cuma runtime), karena
# nilai itu ikut ter-inline ke JS bundle yang dikirim ke browser.
ARG NEXT_PUBLIC_SANITY_PROJECT_ID
ARG NEXT_PUBLIC_SANITY_DATASET
ARG NEXT_PUBLIC_SANITY_API_VERSION
ARG NEXT_PUBLIC_SANITY_PREVIEW_SECRET
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SANITY_PROJECT_ID=$NEXT_PUBLIC_SANITY_PROJECT_ID
ENV NEXT_PUBLIC_SANITY_DATASET=$NEXT_PUBLIC_SANITY_DATASET
ENV NEXT_PUBLIC_SANITY_API_VERSION=$NEXT_PUBLIC_SANITY_API_VERSION
ENV NEXT_PUBLIC_SANITY_PREVIEW_SECRET=$NEXT_PUBLIC_SANITY_PREVIEW_SECRET
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# User non-root demi keamanan -- praktik standar untuk container production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
# server.js bawaan Next.js standalone membaca HOSTNAME. Diisi eksplisit 0.0.0.0
# supaya container pasti menerima koneksi dari luar (Nginx di host), tidak cuma
# dari dalam container sendiri.
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
CMD ["node", "server.js"]
