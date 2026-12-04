#!/usr/bin/env bash
# Ejecución automática de las pruebas con un solo paso:  ./verificar.sh
# Se detiene en el primer fallo. No incluye las E2E (necesitan backend y Keycloak en marcha).
set -e
paso="inicio"
trap 'echo -e "\033[31mFALLÓ en ${paso}\033[0m"' ERR

paso="base de datos (docker compose up -d postgres)"
docker compose up -d postgres
for i in $(seq 1 30); do
  docker compose exec -T postgres pg_isready -U piedrazul_user >/dev/null 2>&1 && break
  sleep 2
done

paso="pruebas y cobertura del backend (mvnw verify)"
chmod +x mvnw && ./mvnw -B verify

paso="instalación del frontend (npm ci)"
(cd frontend && npm ci)
paso="pruebas y cobertura del frontend (npm run test:cov)"
(cd frontend && npm run test:cov)
paso="compilación del frontend (ng build)"
(cd frontend && npx ng build --configuration=development)

echo -e "\033[32mTODO EN VERDE\033[0m"
