# Ejecucion automatica de las pruebas con un solo paso.
# Uso (desde la raiz del proyecto):  .\verificar.ps1
# Se detiene en el primer fallo. No incluye las E2E (necesitan backend y Keycloak en marcha):
# esas se corren aparte con:  cd frontend; npm run e2e
$ErrorActionPreference = 'Continue'

function Fallo([string]$donde) {
    Write-Host ("FALLO en " + $donde) -ForegroundColor Red
    exit 1
}

$paso = 'base de datos (docker compose up -d postgres)'
docker compose up -d postgres
if ($LASTEXITCODE -ne 0) { Fallo $paso }
Write-Host 'Esperando a que PostgreSQL este listo...'
for ($i = 0; $i -lt 30; $i++) {
    docker compose exec -T postgres pg_isready -U piedrazul_user 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 2
}

$paso = 'pruebas y cobertura del backend (mvnw verify)'
.\mvnw -B verify
if ($LASTEXITCODE -ne 0) { Fallo $paso }

Push-Location frontend

$paso = 'instalacion del frontend (npm ci)'
npm ci
if ($LASTEXITCODE -ne 0) { Pop-Location; Fallo $paso }

$paso = 'pruebas y cobertura del frontend (npm run test:cov)'
npm run test:cov
if ($LASTEXITCODE -ne 0) { Pop-Location; Fallo $paso }

$paso = 'compilacion del frontend (ng build)'
npx ng build --configuration=development
if ($LASTEXITCODE -ne 0) { Pop-Location; Fallo $paso }

Pop-Location
Write-Host 'TODO EN VERDE' -ForegroundColor Green
