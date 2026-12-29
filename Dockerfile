FROM node:24-bookworm-slim AS ui
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html auth.config.ts tsconfig*.json postcss.config.* tailwind.config.* ./
COPY public public
COPY src src
RUN npm run build:platform
FROM node:24-bookworm-slim
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/*.mjs ./
COPY backend/migrations migrations
COPY --from=ui /app/platform.local /app/platform.local
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node","index.mjs"]