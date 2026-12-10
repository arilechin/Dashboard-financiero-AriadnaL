# Nombre: Pruebas y entorno de desarrollo

## Alcance

Cambios en frontend, backend, contratos API y configuración de desarrollo.

## Justificación

`backend/tests/test_routes.py` prueba la API con `TestClient` y funciones de dominio; `frontend/src/lib/financial-utils.test.ts` prueba cálculos con Vitest. `frontend/package.json` define scripts de test, lint y build.

## Guía específica del proyecto

- Añade pruebas enfocadas al comportamiento cambiado: en backend usa el `client` y los ejemplos de filtros de `backend/tests/test_routes.py`; en frontend sigue los casos de `computeKPIs` y `computeMonthlyData` de `frontend/src/lib/financial-utils.test.ts`.
- Al cambiar cálculos o contratos, cubre valores límite y forma de respuesta cuando sean relevantes; por ejemplo, fechas inclusivas, importes cero, fechas en diferentes zonas horarias y errores de API. Las pruebas actuales no prueban el renderizado del dashboard ni la comunicación real a través del proxy.
- Con los servicios de `docker-compose.yml` en ejecución, usa los comandos adecuados al cambio desde la raíz:

  ```bash
  docker compose exec backend pytest tests
  docker compose exec frontend npm test
  docker compose exec frontend npm run lint
  docker compose exec frontend npm run build
  ```

- Para levantar el entorno, `README.es.md` documenta `docker compose up --build`; `docker compose config` valida la configuración, pero no comprueba que la app arranque o responda. Registra cualquier prueba no ejecutada y el motivo.
- Trata la configuración de Compose como desarrollo: `backend/Dockerfile` inicia Uvicorn con `--reload` y debugpy en `0.0.0.0:5678`, y `docker-compose.yml` publica ese puerto. Evalúa explícitamente su exposición antes de usarla fuera de un entorno confiable.
- `backend/requirements.txt` no fija versiones y `frontend/Dockerfile` ejecuta `npm install`; evita asumir instalaciones idénticas entre entornos y verifica el resultado cuando cambies dependencias.
