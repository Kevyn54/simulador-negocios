# CONTINUIDAD — Simulador de Negocios (CEDEMI, MIES-ESPOCH)

Documento para retomar el desarrollo con cualquier agente (Codex, Antigravity, Claude) sin romper lo
existente. Actualizado: 15/12/2026 (noche). **Estado: v1 entregada al tutor (Entregable 2). Tickets cerrados: #2, #3, #4,
#8, #9, #10 (PR #13–#18), 33 pruebas aprobadas. En espera de retroalimentación del tutor antes de continuar.
Siguiente orden sugerido: #7 Gastos → #6 Compras → #11 Panel → #5 Kardex → #12 (opcional).** Lee también `AGENTS.md` (reglas del proyecto).

## Reglas rápidas para el agente
- No modificar el Anexo B, la planificación ni las evidencias (están fuera del repositorio).
- No cambiar el vocabulario de `GLOSSARY.md` ni contradecir los ADR de `docs/adr/`.
- No agregar funciones marcadas como "Fuera de alcance" en el issue #1.
- Trabajar **un ticket a la vez**, en su rama, con pruebas (skill `tdd`). No cerrar tickets a mano:
  se cierran al hacer merge del pull request (`Closes #N`).
- Nunca hacer push directo a `main`. Responder en español.

---

## 1. Documentación generada por Claude (asistente de las prácticas)
| Ubicación | Contenido |
|---|---|
| `AGENTS.md` (secciones Idioma, Objetivo, Repositorio y ramas, Diseño, Alcance, Forma de trabajo, Evidencias) | Contexto y reglas del proyecto para el agente |
| `docs/GUIA_ANTIGRAVITY_Y_SKILLS.md` | Guía de uso de Antigravity y del flujo de skills |
| `docs/diseno/paleta-colores.md` | Paleta institucional (tomada del rótulo del centro) |
| `docs/agents/issue-tracker.md` | Plantilla oficial de la skill para usar GitHub Issues con `gh` |
| `docs/planificacion/propuesta-tickets-v1.md`, `docs/planificacion/tickets/A.md … K.md`, `tickets.json` | Tickets v1 (contenido de los issues #2–#12) |
| `scripts/configurar-github.ps1`, `scripts/publicar-tickets.ps1` | Creación del repositorio, ramas, etiquetas y publicación de tickets |
| `.gitignore` | Exclusiones básicas |

Fuera del repositorio (`..\` = carpeta `segundo ciclo entrega`): Anexos B/C/D, registro de asistencia,
planificación y registro de evidencias en Word (`segundo ciclo editable\`), PDFs del Anexo B,
`Avance_Requerimientos_y_Tickets.docx`, `Respaldo_Reunion_Tutor_Avance_Segundo_Ciclo.docx` y
`evidencias\Semana N (...)\` (capturas + Word por semana).

## 2. Documentación generada por Antigravity (agente + skills)
| Ubicación | Skill | Contenido |
|---|---|---|
| `AGENTS.md` (sección "Agent skills") y `docs/agents/domain.md`, `docs/agents/triage-labels.md` | setup-matt-pocock-skills | Configuración de las skills |
| `docs/investigacion/referentes.md` | research | Análisis de Odoo, ERPNext, Alegra, Contífico, Loyverse y factura SRI; sección 4 = funciones mínimas v1 |
| `GLOSSARY.md` | grill-with-docs | Vocabulario oficial del dominio |
| `docs/adr/0001` · `0002` · `0003` | grill-with-docs | Stack backend; costo promedio, stock estricto y decimales; facturación simulada SRI |
| Issue **#1** en GitHub (no está copiado en el repo) | to-spec | Especificación v1: 33 historias de usuario, decisiones y fuera de alcance |
| Propuesta original de tickets (ajustada y publicada por Claude) | to-tickets | Base de los issues #2–#12 |

## 3. Skills
`.agents/skills/` (27 skills de github.com/mattpocock/skills; licencia en `LICENSE-mattpocock-skills`).
Para programar: `implement`, `tdd`, `code-review`, `pr`, `diagnosing-bugs`. Flujo completo en `AGENTS.md`.
En Antigravity se invocan diciendo "usa la skill <nombre>"; en Codex/Claude, leyendo su `SKILL.md`.

## 4. Repositorio
- **https://github.com/Kevyn54/simulador-negocios** (privado; dueño: Kevyn54).
- Ramas: `main` (estable) · `develop` (integración, rama de trabajo actual).
- Ramas de ticket: `feature/<n>-<nombre>` desde `develop`; PR hacia `develop` con `Closes #<n>`.
- Etiquetas: `ready-for-agent`, `ready-for-human`, `needs-info`, `needs-triage`, `wontfix`,
  `modulo:inventario|ventas|compras|facturacion`.
- Entorno local: Windows, PowerShell, Node 24, Git, Docker, GitHub CLI autenticado.

## 5. Primer ticket recomendado: #2 — Base del proyecto en Docker
**Por qué:** es el único sin bloqueos y todos los demás dependen de él (directa o indirectamente).
Corresponde a la **Act4** del Anexo B (entorno Docker, semana 3).

## 6. Requisitos y criterios de aceptación del #2
Fuente: issue #2 y `docs/planificacion/tickets/A.md`.
- [ ] `docker compose up` levanta `frontend` (Next.js + shadcn/ui), `backend` (Express + Prisma) y `db` (PostgreSQL).
- [ ] El frontend muestra un layout base con la paleta de `docs/diseno/paleta-colores.md`.
- [ ] El backend expone `GET /health` que responde OK y confirma conexión con la base de datos.
- [ ] Entorno de pruebas HTTP contra un PostgreSQL real de pruebas, con una prueba de ejemplo que pasa (sin mockear Prisma ni la BD).
- [ ] README con comandos para levantar el proyecto y ejecutar las pruebas.
Decisiones a respetar: ADR 0001 (Node.js + TypeScript, Express, Prisma, PostgreSQL); seam de pruebas = API HTTP (issue #1).

## 7. Archivos para comenzar el #2
`AGENTS.md`, `CONTINUIDAD.md`, issue #1 y #2 (`gh issue view 1`, `gh issue view 2`), `docs/adr/0001-…`,
`docs/diseno/paleta-colores.md`, `GLOSSARY.md`, `.agents/skills/implement/SKILL.md`, `.agents/skills/tdd/SKILL.md`.
Estructura sugerida a crear: `docker-compose.yml`, `frontend/`, `backend/` (con `prisma/`), `.env.example`, `README.md`.

## 8. Coherencia con lo académico (Anexo B, asistencia, evidencias)
| Ticket(s) | Actividad Anexo B | Semana |
|---|---|---|
| #2 | Act4 — Entorno Docker (v1) | S3 (07–11/12) |
| #3, #4 (pantallas) | Act5 — Interfaz shadcn/ui | S3–S4 |
| #3–#7 (backend) | Act6 — Desarrollo incremental del backend | S4–S5 |
| #8–#10 (frontend + integración) | Act7 — Frontend e integración | S5 |
| Pruebas y revisión con el tutor | Act8 — Pruebas funcionales y validación | S6 (04–08/01) |
| README, guías, evidencias | Act9 — Documentación | S6 |
- Prioridad acordada para la v1 (48 h, fin 08/01/2027): **#2 → #3 → #4 → #8 → #10**, luego #11; #5, #6, #7, #9 si alcanza; #12 opcional.
- Mensajes de commit con la actividad: `Act4: ...`, `Act6: ...`.
- Al cerrar cada ticket: avisar al practicante para tomar 1–2 capturas (PR aprobado, pantalla funcionando)
  y guardarlas en `..\evidencias\Semana N (...)\`.
- Receso ESPOCH: 25/12/2026 – 03/01/2027.

## 9. Información que falta documentar
- [ ] Copia de la especificación del issue #1 dentro del repo (`docs/spec-v1.md`), por si el issue cambia.
- [ ] Registro de la aprobación del tutor (15/12/2026) y su retroalimentación (agregar aquí o en `docs/`).
- [ ] `README.md` y `.env.example` (los crea el ticket #2).
- [ ] Plantilla de pull request (la skill `pr` puede generarla).
- [ ] Si el tutor fue agregado como colaborador del repositorio.
- [ ] Evidencias de las semanas 3 a 6 (se agregan al cerrar cada ticket).
