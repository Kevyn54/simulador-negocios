# Guía: Antigravity + skills de mattpocock (Semana 1–2)

## 1. Qué es cada cosa
- **Antigravity IDE**: editor de código de Google con un agente de IA integrado. Le escribes
  en el panel del agente lo que quieres y él lee, crea y modifica archivos y ejecuta comandos
  (te pide permiso para los comandos).
- **Skill**: una carpeta con un archivo `SKILL.md` (instrucciones para el agente). Este proyecto
  ya trae las skills en `.agents/skills/`. Antigravity las detecta al abrir la carpeta.
- **Cómo se usan**: en el panel del agente escribes `/nombre-de-la-skill`
  (por ejemplo `/grill-with-docs`). Varias skills solo se ejecutan si tú las llamas así.

## 2. Primer uso (una sola vez)
1. Abre Antigravity IDE → File → Open Folder → elige la carpeta `simulador-negocios`.
2. Inicia sesión con tu cuenta de Google cuando lo pida.
3. En el panel del agente escribe: `/setup-matt-pocock-skills`
   - Issue tracker: responde **local markdown** (los tickets quedan como archivos en `.scratch/`,
     no necesitas GitHub).
   - Documentos: acepta la ubicación que propone (`docs/`).

## 3. Flujo de trabajo del proyecto (Spec Driven Development)
| Paso | Skill | Qué hace | Qué deja como evidencia |
|---|---|---|---|
| 1 | `/grill-with-docs` | El agente te entrevista sobre el simulador hasta entender el negocio | `GLOSSARY.md`, ADRs en `docs/adr/` |
| 2 | `/to-spec` | Convierte lo conversado en una especificación | Spec con historias de usuario |
| 3 | `/to-tickets` | Divide la spec en tickets pequeños (cada uno atraviesa BD, API y UI) | Tickets en `.scratch/` |
| 4 | `/tdd` | Implementa un ticket: primero la prueba (falla), luego el código (pasa) | Código + pruebas |
| 5 | `/code-review` | Revisa el código antes de cerrar la semana | Observaciones corregidas |

Otras útiles: `/diagnosing-bugs` (errores), `/handoff` (resumen para continuar otro día),
`/teach` (que te explique un concepto).

## 4. Reglas para no hacer "vibe coding"
- No pidas "hazme todo el sistema". Trabaja **un ticket a la vez**.
- Lee lo que el agente propone antes de aceptar. Si no lo entiendes, pídele que lo explique.
- Al final de cada sesión guarda capturas en `docs/evidencias/semana-XX/`.
