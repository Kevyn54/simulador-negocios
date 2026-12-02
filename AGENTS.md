# Simulador de Negocios — Centro de Emprendimiento (CEDEMI)

Proyecto de prácticas de servicio comunitario (ESPOCH – MIES), segundo ciclo.
Practicante: Kevyn Humberto Vargas Sangolquiza. Tutor externo: Ing. Cristian Guerra.

## Idioma
Responde siempre en español. El código y los nombres técnicos pueden ir en inglés.

## Objetivo
Construir un simulador web donde un emprendedor registra su negocio (productos, costos,
precios, ventas esperadas) y simula escenarios para ver ingresos, costos, utilidad,
punto de equilibrio y flujo de caja.

## Alcance de este ciclo (v1)
- Backend (API + base de datos PostgreSQL) y frontend (React/Next.js con shadcn/ui).
- Todo corre en desarrollo con Docker (docker-compose: frontend, backend, db).
- v2 (fuera de este ciclo): producción con Supabase y Vercel.

## Forma de trabajo: Spec Driven Development (no "vibe coding")
1. /grill-with-docs  → entrevista para aclarar el dominio; crea GLOSSARY.md y ADRs.
2. /to-spec          → escribe la especificación (problema, solución, historias de usuario).
3. /to-tickets       → divide la especificación en tickets verticales (tracer bullets).
4. /tdd              → implementa cada ticket con prueba primero (red → green).
5. /code-review      → revisión antes de cerrar cada entrega semanal.

## Evidencias
Guarda capturas y notas de cada semana en docs/evidencias/semana-XX/.

## Agent skills

### Issue tracker

Local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical defaults (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`GLOSSARY.md` at repo root and `docs/adr/`). See `docs/agents/domain.md`.

