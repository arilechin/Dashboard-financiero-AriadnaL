# Mapa y verificación de la aplicación

## 1. Instrucciones de ejecución

### Levantar los servicios

Desde la raíz del repositorio:

```bash
docker compose up --build
```

El comando construye y ejecuta los dos servicios definidos en `docker-compose.yml`. El frontend ejecuta Vite en el puerto `5173`; el backend ejecuta Uvicorn en `8000` y expone además `5678` para `debugpy`.

| Servicio | URL local | Uso |
| --- | --- | --- |
| Frontend | <http://localhost:5173> | Dashboard React servido por Vite |
| Backend | <http://localhost:8000> | API FastAPI |
| Salud del backend | <http://localhost:8000/health> | Comprueba que la API responde |
| Documentación de la API | <http://localhost:8000/docs> | Swagger UI de FastAPI |
| OpenAPI | <http://localhost:8000/openapi.json> | Esquema generado por FastAPI |

Para comprobar los servicios desde otra terminal, mientras Compose sigue activo:

```bash
curl -fsS http://localhost:8000/health
curl -fsS http://localhost:8000/api/metrics
curl -fsSI http://localhost:5173/
```

La primera petición debe responder `{"status":"ok"}` y la segunda devolver movimientos financieros en JSON. En el navegador también se puede abrir el frontend y la documentación de la API mediante las URLs de la tabla.

En Codespaces, abre el puerto 5173 desde la pestaña **Puertos**. Compose pasa el nombre del Codespace y el dominio de reenvío a Vite para permitir ese host; al cambiar de Codespace, ejecuta `docker compose up -d` de nuevo.

Comprobación del 2026-12-10: los puertos 5173 y 8000 respondieron HTTP 200 para el frontend, el proxy, salud, documentación y métricas; el proxy devolvió 360 movimientos. El puerto 5678 aceptó una conexión TCP, pero no se probó una sesión de depuración. Las URL reenviadas de 5173 y 8000 redirigieron a la autenticación de GitHub sin sesión; el acceso autenticado y el renderizado en navegador no se verificaron.

Para ejecutar las pruebas con las dependencias instaladas por las imágenes:

```bash
docker compose exec backend pytest
docker compose exec frontend npm test
docker compose exec frontend npm run build
```

Detén y elimina los contenedores de este Compose con `docker compose down`.

### Rutas de API implementadas

Las rutas están declaradas en `backend/app/routes.py`:

- `GET /health`
- `GET /api/metrics` (acepta `start_date`, `end_date`, `category` y `operation_type`)
- `GET /api/metrics/facets`
- `GET /api/metrics/summary` (incluye `group_by`, fechas y filtros)
- `GET /api/metrics/categories/top`
- `GET /api/metrics/comparison` (requiere `start_date` y `end_date`)
- `GET /api/metrics/alerts`
- `GET /api/metrics/b2b`
- `GET /api/metrics/b2c`

## 2. Resumen del proyecto

Es un dashboard de métricas financieras. El punto de entrada HTML es `frontend/index.html`, que carga `frontend/src/main.tsx`; este monta el componente raíz `frontend/src/App.tsx`. `App` solicita `GET /api/metrics`, calcula KPIs y agregados mensuales usando `frontend/src/lib/financial-utils.ts`, y presenta las cifras mediante `frontend/src/components/dashboard/kpi-row.tsx`, `income-outcome-chart.tsx` y `profit-percent-chart.tsx`. Los tipos compartidos por esas funciones están en `frontend/src/lib/financial-types.ts`.

El cliente obtiene el prefijo de API de `VITE_API_BASE_URL` (vacío si no está definido) en `frontend/src/App.tsx`. En el uso previsto por Compose, `frontend/vite.config.ts` proxifica las peticiones `/api` a `http://backend:8000`; `backend` es el nombre del servicio de Compose, no el hostname que debe usar el navegador. El proxy mantiene las peticiones del frontend en el mismo origen `localhost:5173`.

El contenedor del backend arranca `app.main:app` con Uvicorn, como especifica `backend/Dockerfile`. `backend/app/main.py` crea la aplicación FastAPI, configura CORS e incluye el router de `backend/app/routes.py`. Las rutas de métricas construyen datos con `generate_mock_movements(seed=42)` y realizan filtros y cálculos en Python. No hay un servicio de base de datos en `docker-compose.yml`; el backend no conecta con una base de datos y los movimientos se generan en memoria.

Configuración y dependencias revisadas: `docker-compose.yml`, `frontend/package.json`, `frontend/vite.config.ts`, `frontend/Dockerfile`, `backend/Dockerfile` y `backend/requirements.txt`. Los README son `README.md` y `README.es.md`; ambos recomiendan `docker compose up --build` y describen los puertos anteriores.

## 3. Tabla de verificación

| Afirmación | Estado | Evidencia / corrección |
| --- | --- | --- |
| Compose define frontend y backend y publica los puertos 5173, 8000 y 5678. | ✅ Verificada en código | `docker-compose.yml`; `docker compose config` también valida esa configuración. |
| El frontend sirve el dashboard con React, TypeScript y Vite. | ✅ Verificada parcialmente en ejecución | `frontend/package.json`, `frontend/index.html`, `frontend/src/main.tsx` y `frontend/vite.config.ts`; `http://localhost:5173/` respondió HTTP 200. No se verificó el renderizado en el navegador. |
| El frontend obtiene los datos desde la API por `/api/metrics`. | ✅ Verificada parcialmente en ejecución | `frontend/src/App.tsx` realiza la solicitud; `http://localhost:5173/api/metrics` respondió HTTP 200 a través del proxy. No se verificó el consumo ni el renderizado de la respuesta en el navegador. |
| El backend es FastAPI/Uvicorn y declara las rutas de salud y métricas indicadas arriba. | ✅ Verificada parcialmente en ejecución | `backend/app/main.py`, `backend/app/routes.py` y `backend/Dockerfile`; `/health` respondió `{"status":"ok"}` y las pruebas del backend pasaron. No se comprobaron todas las rutas mediante HTTP real. |
| La aplicación usa una base de datos persistente. | ❌ Incorrecta | Compose solo declara frontend y backend; `backend/app/routes.py` genera movimientos simulados en memoria. |
| Los movimientos mostrados son datos de 2024. | ❌ Incorrecta / corregida | El encabezado muestra el texto fijo `2024 - Full Year` en `frontend/src/App.tsx`, pero el backend genera fechas respecto a `date.today()` en `backend/app/routes.py`; no se aplica en el frontend un filtro por 2024. |
| `frontend/.env.example` está disponible para configurar otra API, como indican los README. | ❓ Sin verificar | `README.md` y `README.es.md` lo mencionan, y `frontend/src/App.tsx` lee `VITE_API_BASE_URL`; no se pudo confirmar el contenido/disponibilidad del archivo de ejemplo. |
| Las pruebas y el build pasan en este entorno. | ✅ Verificada en contenedores | El 2026-12-10, `docker compose exec -T backend pytest tests` pasó (15 pruebas; una advertencia de deprecación de Starlette/httpx), `docker compose exec -T frontend npm test` pasó (5 pruebas) y `docker compose exec -T frontend npm run build` pasó (advertencia de chunk superior a 500 kB). |
