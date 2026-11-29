FROM node:24.22.3-alpine@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5 AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && pinned="$(node -p 'require("./package.json").packageManager.split("@")[1]')" \
    && if [ "$(npm --version)" != "$pinned" ]; then npm install --global "npm@$pinned" --no-audit --no-fund; fi \
    && npm ci --no-audit --no-fund
COPY apps/web/index.html apps/web/vite.config.js ./apps/web/
COPY apps/web/src ./apps/web/src
RUN npm run build -w @secureflow/web

FROM nginx:alpine-slim@sha256:c293b28729906d97fa5302fce3bd79bd27a3ea9a5d9604e21c6ff0ebf14549fc
COPY --chown=nginx:nginx deploy/nginx.conf /etc/nginx/nginx.conf
COPY --chown=nginx:nginx --from=build /app/apps/web/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=5s --timeout=4s --start-period=5s --retries=10 CMD ["wget","-Y","off","-q","-O","/dev/null","http://127.0.0.1:8080/healthz"]
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
