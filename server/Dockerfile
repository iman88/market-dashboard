FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 4000

# dev:docker (nodemon --legacy-watch, polling-based) instead of dev
# (node --watch) — node's native fs.watch doesn't reliably see changes
# through Docker Desktop's Windows/Mac bind-mount filesystem layer, the
# same issue that affects Vite's default watcher (see vite.config.js).
CMD ["npm", "run", "dev:docker"]