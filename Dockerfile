
ARG NODE_IMAGE=dockerregistry.europe.phoenixcontact.com/node:lts-slim

# --- Base ---------------------------------------------------------------
FROM ${NODE_IMAGE} AS base
ARG NPM_REGISTRY=http://dockerregistry.europe.phoenixcontact.com/repository/pxc-private-npm-reference/
WORKDIR /app
RUN npm config set registry "${NPM_REGISTRY}"
COPY package.json package-lock.json ./

# --- Build ---------------------------------------------------------------
FROM base AS build
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
RUN npm run build

# --- Runtime dependencies only --------------------------------------------
# The SSR bundle imports react, @tanstack/* and similar at runtime, so the
# production dependencies are still needed. Dev tooling (vite, typescript,
# eslint) is left out.
FROM base AS prod-deps
RUN npm ci --omit=dev --legacy-peer-deps --ignore-scripts --no-audit --no-fund \
    && npm cache clean --force

# --- Runtime ---------------------------------------------------------------
FROM ${NODE_IMAGE} AS runtime
# API_URL (the backend's base URL) is read at runtime, so the same image
# runs in every environment. Kubernetes sets it per deployment.
ENV NODE_ENV=production \
    PORT=8080
WORKDIR /app

COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json server.mjs ./

# The official Node image ships an unprivileged "node" user (uid 1000).
USER node

EXPOSE 8080
CMD ["node", "server.mjs"]