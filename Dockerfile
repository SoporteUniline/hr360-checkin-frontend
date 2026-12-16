# Etapa 1: build
FROM node:20-alpine AS builder
WORKDIR /app
ARG NEXT_PUBLIC_RUTA_BACKEND
ENV NEXT_PUBLIC_RUTA_BACKEND=$NEXT_PUBLIC_RUTA_BACKEND
ARG NEXT_PUBLIC_RUTA_DOMAIN
ENV NEXT_PUBLIC_RUTA_DOMAIN=$NEXT_PUBLIC_RUTA_DOMAIN
ARG ADAMIA_DEMO_SHARED
ENV ADAMIA_DEMO_SHARED=$ADAMIA_DEMO_SHARED
ARG ADAMIA_DEMO_INSTANCE
ARG ADAMIA_DEMO_BASE_PATH
ENV ADAMIA_DEMO_INSTANCE=$ADAMIA_DEMO_INSTANCE
ENV ADAMIA_DEMO_BASE_PATH=$ADAMIA_DEMO_BASE_PATH
ARG NEXT_PUBLIC_RECRUITMENT_ENABLED
ENV NEXT_PUBLIC_RECRUITMENT_ENABLED=$NEXT_PUBLIC_RECRUITMENT_ENABLED
ARG NEXT_PUBLIC_AWS_URL
ENV NEXT_PUBLIC_AWS_URL=$NEXT_PUBLIC_AWS_URL
ARG NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ENV NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=$NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
# (16/12/2026, INC-013) Manifiesto de .next/static (ruta, bytes, SHA-256): el health check lo compara contra lo que
# entrega el servidor. Se guarda fuera de static para que no se publique.
RUN node scripts/manifiesto-estaticos.mjs .next/static --salida .next/manifiesto-estaticos.json

# Etapa 2: imagen final con standalone output
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/.next/manifiesto-estaticos.json ./.next/manifiesto-estaticos.json

EXPOSE 3000
CMD ["node", "server.js"]
