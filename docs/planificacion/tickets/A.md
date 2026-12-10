Parte de #1 (Spec: Simulador de Negocios CEDEMI v1)

**Bloqueado por:** Ninguno (se puede empezar)

## Qué construir

Dejar listo el esqueleto del sistema para que todo lo demás se construya encima.

## Criterios de aceptación

- [ ] `docker compose up` levanta 3 servicios: `frontend` (Next.js + shadcn/ui), `backend` (Express + Prisma) y `db` (PostgreSQL).
- [ ] El frontend muestra un layout base con la paleta institucional (`docs/diseno/paleta-colores.md`).
- [ ] El backend expone `GET /health` que responde OK y confirma conexión con la base de datos.
- [ ] Existe un entorno de pruebas HTTP contra un PostgreSQL real de pruebas y una prueba de ejemplo pasa.
- [ ] README con los comandos para levantar el proyecto y ejecutar las pruebas.
