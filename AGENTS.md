# Simulador de Negocios — Centro de Emprendimiento (CEDEMI)

Proyecto de prácticas de servicio comunitario (ESPOCH – MIES), segundo ciclo.
Practicante: Kevyn Humberto Vargas Sangolquiza. Tutor externo: Ing. Cristian Guerra.

## Idioma
Responde siempre en español. El código y los nombres técnicos pueden ir en inglés.

## Objetivo
Continuación del proyecto MIES-ESPOCH "Empoderamiento del emprendimiento en Chimborazo".
Construir un aplicativo web de gestión para los negocios del centro de emprendimiento
(Simulador de Negocios), dividido en módulos:
- Productos e inventario
- Ventas
- Compras
- Facturación
- Panel de resultados del negocio (ingresos, costos, utilidad)
Para los requerimientos se toman como referencia aplicativos de gestión de negocios existentes.

## Repositorio y ramas (GitHub)
- `main`: versión estable. `develop`: integración.
- Una rama por módulo: `feature/inventario`, `feature/ventas`, `feature/compras`, `feature/facturacion`.
- Respaldar (commit + push) al final de cada sesión de trabajo.

## Diseño
Paleta institucional del Centro Consultor de Emprendimiento FIE en docs/diseno/paleta-colores.md
(morado #3B2A7A, morado medio #6B4FA0, rojo #C0392B, naranja #E09A4A).

## Alcance de este ciclo (v1)
- Backend (API + base de datos PostgreSQL) y frontend (React/Next.js con shadcn/ui).
- Todo corre en desarrollo con Docker (docker-compose: frontend, backend, db).
- v2 (fuera de este ciclo): producción con Supabase y Vercel.

## Forma de trabajo: Spec Driven Development (no "vibe coding")
0. ask-matt          → indica qué skill o flujo usar según la situación.
1. /grill-with-docs  → entrevista para aclarar el dominio; crea GLOSSARY.md y ADRs.
2. /to-spec          → escribe la especificación (problema, solución, historias de usuario).
3. /to-tickets       → divide la especificación en tickets verticales (tracer bullets).
4. /tdd              → implementa cada ticket con prueba primero (red → green).
5. /code-review      → revisión antes de cerrar cada entrega semanal.

## Evidencias
Guarda capturas y notas de cada semana en docs/evidencias/semana-XX/.

## Agent skills

### Issue tracker

GitHub Issues del repositorio privado simulador-negocios (CLI `gh`). See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical defaults (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` at repo root and `docs/adr/`). See `docs/agents/domain.md`.

