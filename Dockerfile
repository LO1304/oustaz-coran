FROM node:22-slim AS base

WORKDIR /app

# Install dependencies
COPY package.json ./
RUN npm install --no-audit --no-fund

# Build Next.js standalone
COPY . .
RUN npm run build

# Production runner
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV HOSTNAME="0.0.0.0"
ENV STORAGE_DIR="/app/storage"
ENV OUSTAZ_PIN="1304"

RUN mkdir -p /app/storage/data /app/storage/uploads && chmod -R 777 /app/storage

COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public

EXPOSE 8080

CMD ["node", "server.js"]
