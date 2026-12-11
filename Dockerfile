FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY server.js docker-entrypoint.js ./
COPY routes ./routes
COPY src ./src
COPY public ./public
COPY content ./content
RUN mkdir -p uploads goal backup public/rolik
EXPOSE 7070
CMD ["node", "docker-entrypoint.js"]
