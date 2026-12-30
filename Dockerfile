FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY engine/package.json engine/
COPY web/package.json web/
COPY server/package.json server/
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY engine/package.json engine/
COPY web/package.json web/
COPY server/package.json server/
RUN npm ci --omit=dev --workspace server
COPY server/src server/src
COPY --from=build /app/web/dist web/dist
USER node
CMD ["node", "server/src/main.ts"]
