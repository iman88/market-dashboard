# node 24.24.0, pinned 2026-12-16; to update: docker pull node:24-alpine, copy the new digest
FROM node:24-alpine@sha256:427a23a8622a9e535f4b665861ed9a07ee18b11955de2ba73e461681beaafb44

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 4000

# dev:docker (nodemon --legacy-watch, polling-based) instead of dev
# (node --watch) — node's native fs.watch doesn't reliably see changes
# through Docker Desktop's Windows/Mac bind-mount filesystem layer, the
# same issue that affects Vite's default watcher (see vite.config.js).
CMD ["npm", "run", "dev:docker"]