# Install dependencies separately so Docker can cache this layer between source edits.
FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Build Next.js with its standalone server output enabled in next.config.ts.
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Keep the production image small and run the server as an unprivileged user.
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# Cloud Run injects PORT; 8080 is also the local/default container port.
ENV PORT=8080
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8080
CMD ["node", "server.js"]
