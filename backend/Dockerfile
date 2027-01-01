# ---------- Stage 1: compile TypeScript ----------
FROM node:24-alpine AS build
WORKDIR /app

# Only the files npm needs, so Docker can reuse the install when just code changes.
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend

COPY backend/ backend/
RUN npm run build --workspace backend

# ---------- Stage 2: the image that runs ----------
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --omit=dev && npm cache clean --force

COPY --from=build /app/backend/dist backend/dist
COPY backend/migrations backend/migrations

# Not root, so a break-in gets fewer rights inside the container.
USER node
WORKDIR /app/backend
# Inside a container, 127.0.0.1 is only reachable from that same container.
ENV HOST=0.0.0.0
EXPOSE 3000
CMD ["node", "dist/server.js"]