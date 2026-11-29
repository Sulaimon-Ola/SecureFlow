# Build and run SecureFlow containers

Use Docker Engine with BuildKit, Docker Compose v2, Node.js as pinned in `.nvmrc`, and OpenSSL. The Dockerfiles build from the npm lockfile and use reviewed Docker Official Image digests for Node, Nginx and PostgreSQL. To refresh a pin, inspect the official tag with `docker buildx imagetools inspect`, review the upstream release and advisory information, and verify the new images and smoke checks in a PR.

| Service | Runtime |
| --- | --- |
| Web | Nginx under an unprivileged account. It serves built Vite assets, supports SPA deep links, and proxies same-origin API requests. It uses a read-only root and a temporary filesystem for Nginx state. |
| API and migrations | Node runs under the non-root `node` account with API-only production dependencies. Compose mounts secrets, drops capabilities and uses a read-only root. The API health check verifies migrated PostgreSQL tables. |
| Database | PostgreSQL 17 with a private Compose network and named volume. The initializer creates a non-superuser database owner for the API and migrations. PostgreSQL has its own administrative password. |

## Local development

From the repository root, run the following in Bash. Keep both password files for as long as the volume exists because PostgreSQL initializes credentials only once.

```sh
secret_dir=$(mktemp -d)
export DB_PASSWORD_FILE="$secret_dir/application"
export DB_ADMIN_PASSWORD_FILE="$secret_dir/administrator"
openssl rand -hex 32 > "$DB_PASSWORD_FILE"
openssl rand -hex 32 > "$DB_ADMIN_PASSWORD_FILE"
chmod 644 "$DB_PASSWORD_FILE" "$DB_ADMIN_PASSWORD_FILE"
export ADMIN_TOKEN=$(openssl rand -hex 32)
docker compose -f compose.yaml -f compose.local.yaml up --build --wait
curl --fail http://127.0.0.1:8088/api/ready
```

The private parent directory restricts host access. The mounted files need to be readable by their container users because local Compose implements file-backed secrets with bind mounts. To use product administration in the local instance, provide the token from your shell to the browser without sharing or logging it. The shell-injected token exists only for local development. Staging uses the production API mode, which disables admin writes.

For a managed build proxy that uses an additional TLS CA, build each image explicitly and then start Compose with `--no-build`:

```sh
for app in api web; do
  docker buildx build --load --secret id=npm_ca,src=/path/to/trusted-ca-bundle.pem \
    -f "apps/$app/Dockerfile" -t "secureflow-$app:local" .
done
docker compose -f compose.yaml -f compose.local.yaml up --no-build --wait
```

Stop local containers with `docker compose -f compose.yaml -f compose.local.yaml down`. Use `down --volumes` only for a disposable database you intend to delete. Local and staging bind loopback ports 8088 and 8089 respectively and each receives its own database volume and two project-scoped networks. PostgreSQL has no published port.

## Staging verification

Set `API_IMAGE` and `WEB_IMAGE` to repository-qualified digests from an approved build and use fresh password files. Start from a disposable database. Run `bash scripts/deploy-staging.sh` to pull the images, wait for migrations and health, insert one fictional product, and verify the SPA fallback, readiness, checkout, persisted order, stock update and disabled product administration. Use `docker compose -f compose.yaml -f compose.staging.yaml down --volumes` to discard disposable staging.
