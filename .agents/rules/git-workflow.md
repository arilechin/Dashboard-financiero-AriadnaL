# Nombre: Flujo de cambios y documentación

## Alcance

Cambios del repositorio, archivos de configuración y documentación de progreso.

## Justificación

`AGENTS.md` pide revisar las reglas y el banco de memoria antes de actuar. `memory-bank/progress.md` registra fases y límites de verificación, y `.gitignore` excluye entornos, dependencias y artefactos generados.

## Guía específica del proyecto

- Antes de modificar, revisa `AGENTS.md`, `.agents/rules/`, `.agents/skills/` y `memory-bank/`, además del estado de Git; respeta los cambios preexistentes.
- Mantén sincronizada la documentación afectada por cambios de ejecución o arquitectura: `README.md`, `README.es.md` y `verification.md` describen comandos, puertos y flujo actual.
- En las entradas de progreso, distingue hechos observados de riesgos o verificaciones pendientes; la entrada previa de `memory-bank/progress.md` separa la validación de Compose del arranque no verificado.
- No añadas secretos ni productos locales ignorados: `.gitignore` excluye, entre otros, `.env`, `frontend/node_modules/`, `frontend/dist/` y `backend/.venv/`.
- No presupongas una convención única para mensajes de commit: el historial reciente contiene tanto `feat: use Vite API proxy and document frontend env setup` como `fase 1: resumen, verificacion y progress en memory.bank`. Crea commits o ramas solo cuando se soliciten.
