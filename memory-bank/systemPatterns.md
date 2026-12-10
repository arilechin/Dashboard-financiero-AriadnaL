# Patrones del sistema

## Componentes y puntos de entrada

1. [frontend/index.html](../frontend/index.html) carga [main.tsx](../frontend/src/main.tsx), que monta [App.tsx](../frontend/src/App.tsx) en el elemento `root`.
2. `App` gestiona la solicitud, los estados de carga y error y la composición de los componentes del dashboard. [financial-utils.ts](../frontend/src/lib/financial-utils.ts) concentra los cálculos de KPIs y agregados mensuales; [financial-types.ts](../frontend/src/lib/financial-types.ts) define los tipos del cliente.
3. [backend/Dockerfile](../backend/Dockerfile) arranca `app.main:app`; [main.py](../backend/app/main.py) crea FastAPI, configura CORS y registra el `APIRouter` de [routes.py](../backend/app/routes.py). Este último agrupa modelos Pydantic, generación simulada, funciones de cálculo y endpoints.

## Flujo de datos

En el flujo de desarrollo con Compose:

```text
Navegador -> Vite /api -> backend:8000 -> router FastAPI
          <- JSON de movimientos generados en memoria <-
          -> cálculos de KPIs y datos mensuales en el cliente -> componentes
```

La petición concreta se realiza en [App.tsx](../frontend/src/App.tsx). Cuando `VITE_API_BASE_URL` no está definida, usa un prefijo vacío; [vite.config.ts](../frontend/vite.config.ts) envía `/api` a `http://backend:8000`, nombre del servicio definido en [docker-compose.yml](../docker-compose.yml). Si se configura `VITE_API_BASE_URL`, el cliente usa ese prefijo en lugar de la ruta relativa.

`GET /api/metrics` genera y filtra movimientos en [routes.py](../backend/app/routes.py); el frontend calcula sus propias métricas con [financial-utils.ts](../frontend/src/lib/financial-utils.ts). Las rutas de resúmenes, comparación y alertas existen en el backend, pero [App.tsx](../frontend/src/App.tsx) no las consume.

## Contrato y límites

- El modelo `FinancialMovement` de [routes.py](../backend/app/routes.py) y la interfaz de [financial-types.ts](../frontend/src/lib/financial-types.ts) comparten `create_date`, `amount`, `operation_type`, `category` y `business_type`; se mantienen en archivos separados.
- [financial-api.ts](../frontend/src/lib/financial-api.ts) comprueba el estado HTTP y valida el JSON de movimientos antes de que [App.tsx](../frontend/src/App.tsx) calcule las métricas; las respuestas inválidas producen el estado de error.
- Las funciones de cálculo son independientes de la presentación y tienen pruebas en [financial-utils.test.ts](../frontend/src/lib/financial-utils.test.ts); [test_routes.py](../backend/tests/test_routes.py) cubre el router con `TestClient`.
- No se ha identificado una base de datos conectada en [docker-compose.yml](../docker-compose.yml) ni en [routes.py](../backend/app/routes.py). El frontend no lee directamente un almacén persistente.
