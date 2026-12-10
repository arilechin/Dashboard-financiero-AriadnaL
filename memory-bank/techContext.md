# Contexto tecnológico

## Frontend

- React y React DOM 19, TypeScript, Vite, Tailwind CSS, Recharts y Lucide están declarados en [package.json](../frontend/package.json); los componentes y cálculos están en [frontend/src](../frontend/src/).
- [package.json](../frontend/package.json) define `dev`, `build`, `lint`, `test`, `test:watch` y `test:coverage`. Vitest y ESLint figuran como dependencias de desarrollo.
- [vite.config.ts](../frontend/vite.config.ts) configura los plugins de React y Tailwind, el alias `@` y el proxy de desarrollo `/api`.

## Backend

- [requirements.txt](../backend/requirements.txt) declara FastAPI, Uvicorn, debugpy, pytest, pytest-cov y httpx sin versiones fijadas. Los modelos usan Pydantic en [routes.py](../backend/app/routes.py).
- [main.py](../backend/app/main.py) crea la aplicación FastAPI y registra sus rutas; [tests/test_routes.py](../backend/tests/test_routes.py) usa pytest y `TestClient`.

## Base de datos

No hay un servicio de base de datos en [docker-compose.yml](../docker-compose.yml) ni conexión a una base de datos en las rutas revisadas: [routes.py](../backend/app/routes.py) genera los movimientos en memoria. No se observa persistencia de movimientos en el flujo actual.

## Docker y ejecución

- [docker-compose.yml](../docker-compose.yml) define `frontend` y `backend`, monta sus directorios de código y publica `5173`, `8000` y `5678`. `depends_on` ordena el inicio del backend antes del frontend, sin configurar una comprobación de disponibilidad.
- [frontend/Dockerfile](../frontend/Dockerfile) usa `node:24-alpine`, instala dependencias con `npm install` y ejecuta Vite en `0.0.0.0:5173`.
- [backend/Dockerfile](../backend/Dockerfile) usa `python:3.13-slim` y ejecuta Uvicorn con recarga mediante debugpy: API en `0.0.0.0:8000` y depurador en `0.0.0.0:5678`. Es una configuración de desarrollo cuya exposición debe evaluarse antes de otros usos.
- [README.es.md](../README.es.md) indica `docker compose up --build`; la validación real y sus límites se registran en [progress.md](./progress.md).
