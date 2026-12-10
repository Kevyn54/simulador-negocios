# Backend en Node.js + TypeScript con Express, Prisma ORM y PostgreSQL

En la arquitectura en contenedores Docker (`frontend`, `backend`, `db`), se eligió implementar el servicio `backend` con Node.js + TypeScript, Express y Prisma ORM conectado a PostgreSQL, en lugar de Python/FastAPI o de colocar la lógica dentro de Next.js. Esto unifica el lenguaje técnico entre frontend y backend para acelerar el desarrollo dentro del alcance de 48 horas y mantiene el esquema de base de datos tipado y versionado con migraciones de Prisma.
