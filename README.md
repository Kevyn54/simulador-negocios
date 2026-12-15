# Simulador de Negocios · CEDEMI

## Desarrollo local

Inicia Docker Desktop con contenedores Linux y ejecuta desde la raíz del repositorio:

```sh
docker compose up --build
```

En los siguientes arranques basta con `docker compose up`. Reconstruye las imágenes si cambian las dependencias o el esquema de Prisma. Para cambiar los puertos, copia `.env.example` como `.env` y ajusta sus valores.

- Abre [la portada](http://localhost:3000) de Next.js con shadcn/ui.
- Visita [GET /health](http://localhost:4000/health). Express consulta PostgreSQL con Prisma. Devuelve HTTP 200 con `{"status":"OK","database":"connected"}` o HTTP 503 si falla la consulta.

PostgreSQL 17 guarda los datos en el volumen `datos`. El primer arranque crea las bases `cedemi` y `cedemi_test`. Las credenciales de Compose son solo para desarrollo. La base de datos no publica puertos en el equipo.

## Pruebas

Con los servicios activos, ejecuta en otra terminal:

```sh
docker compose exec backend npm test
docker compose exec backend npm run typecheck
docker compose exec frontend npm run typecheck
```

La prueba abre un servidor HTTP en un puerto temporal y usa `TEST_DATABASE_URL` para consultar la base real `cedemi_test`. Si falta esa variable, la prueba falla. Para detener los servicios y conservar los datos, ejecuta `docker compose down`.
