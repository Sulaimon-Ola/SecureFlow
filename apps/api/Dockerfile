FROM node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && pinned="$(node -p 'require("./package.json").packageManager.split("@")[1]')" \
    && if [ "$(npm --version)" != "$pinned" ]; then npm install --global "npm@$pinned" --no-audit --no-fund; fi \
    && npm ci --workspace @secureflow/api --omit=dev --ignore-scripts --no-audit --no-fund

FROM node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS runtime-base
RUN rm -rf /usr/local/lib/node_modules /opt/yarn-* \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg

FROM scratch
COPY --from=runtime-base / /
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY --chown=node:node --from=dependencies /app/node_modules ./node_modules
COPY --chown=node:node apps/api/package.json apps/api/server.js apps/api/migrate.js ./apps/api/
COPY --chown=node:node apps/api/src ./apps/api/src
COPY --chown=node:node apps/api/migrations ./apps/api/migrations
USER node
EXPOSE 3000
HEALTHCHECK --interval=5s --timeout=4s --start-period=5s --retries=10 CMD ["node","-e","fetch('http://127.0.0.1:3000/api/ready').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "apps/api/server.js"]
