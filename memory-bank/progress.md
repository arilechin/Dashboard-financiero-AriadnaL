# Progreso del proyecto

## 2026-12-10 — Mapa y documentación de verificación

- **Fase:** documentación y verificación de arquitectura.
- **Qué hice:** revisé configuración, README, puntos de entrada y código de frontend/backend; documenté el flujo, los endpoints, los comandos y las afirmaciones verificadas o corregidas.
- **Archivos creados o modificados:** `verification.md`; `memory-bank/progress.md`.
- **Stack tecnológico revisado:** React 19, TypeScript, Vite, Tailwind CSS y Recharts en frontend; Python 3.13, FastAPI, Uvicorn y debugpy en backend; Docker Compose para los dos servicios. No se encontró configuración de base de datos.
- **Estado actual:** `docker compose config` pasó y confirmó los servicios/puertos. Las pruebas locales no se ejecutaron porque no están instalados `pytest` ni `vitest`; el build de imágenes falló en BuildKit al preparar snapshots, antes de iniciar la app. El estado funcional en ejecución queda sin verificar.

## 2026-12-10 — Análisis de código y reglas propuestas

- **Fase 2:** análisis de arquitectura, convenciones y riesgos; documentación de reglas.
- **Qué hice:** revisé frontend, backend, pruebas, configuración y documentación; contrasté la configuración de Compose y el comportamiento de fechas en una zona horaria occidental; redacté guías basadas en los hallazgos sin modificar la aplicación.
- **Archivos creados o modificados:** `.agents/rules/backend-conventions.md`, `.agents/rules/frontend-structure.md`, `.agents/rules/testing-dx.md`, `.agents/rules/git-workflow.md` y `memory-bank/progress.md`.
- **Stack tecnológico en el que actué:** documentación de React/TypeScript/Vite/Tailwind/Recharts, Python/FastAPI/Pydantic/Uvicorn, pytest/Vitest y Docker Compose.
- **Estado actual:** `docker compose config --quiet` pasó. La comprobación de Node con `TZ=America/Los_Angeles` mostró que `2024-02-01` se interpreta localmente como 31 de enero. No se modificó ni se levantó la aplicación en esta fase; las pruebas y el arranque siguen sin verificar como se explica en la entrada anterior y `verification.md`. Algunas entradas del inventario están excluidas por la política de contenido de la organización, por lo que las conclusiones se limitan a los archivos accesibles.

### Arquitectura

- `frontend/index.html` carga `frontend/src/main.tsx`, que monta `frontend/src/App.tsx`; este consulta `/api/metrics`, calcula los KPIs con `frontend/src/lib/financial-utils.ts` y entrega resultados a componentes de `frontend/src/components/dashboard/`. Se observa separación entre cálculo y presentación, no un patrón de arquitectura formal declarado.
- `frontend/vite.config.ts` proxifica `/api` a `http://backend:8000`; `docker-compose.yml` define los servicios `frontend` y `backend`. `backend/app/main.py` registra el router de `backend/app/routes.py`, donde coexisten modelos, generación, cálculos y endpoints.
- La fuente actual es simulada: `backend/app/routes.py` genera 360 movimientos con `seed=42` y fechas relativas a `date.today()`; `docker-compose.yml` no define base de datos. Riesgo: no hay persistencia de movimientos en el flujo revisado y el encabezado fijo `2024 - Full Year` de `frontend/src/App.tsx` puede no corresponder al período generado.
- Riesgo de precisión: el modelo `FinancialMovement` usa `float` y los agregados se redondean en `backend/app/routes.py`; el frontend utiliza `number` en `frontend/src/lib/financial-types.ts`. No se ha validado una precisión monetaria contractual.

### Naming

- El contrato compartido usa `snake_case` (`create_date`, `operation_type`, `business_type`) tanto en `backend/app/routes.py` como en `frontend/src/lib/financial-types.ts`; las métricas internas de React usan `camelCase` (`totalIncome`, `profitPercent`). Riesgo: ambos contratos se mantienen por separado y pueden divergir.
- Se observan funciones Python en `snake_case` como `filter_movements` en `backend/app/routes.py`, componentes en PascalCase como `KPICard` en `frontend/src/components/dashboard/kpi-card.tsx` y archivos de componentes en kebab-case. `frontend/src/App.tsx` y `frontend/src/components/dashboard/kpi-card.tsx` usan estilos distintos de comillas y punto y coma: no hay una convención uniforme observable para esos detalles.

### Error Handling

- `frontend/src/App.tsx` comprueba `response.ok` y muestra un mensaje si falla la petición, pero descarta los detalles de la excepción y confía en que `response.json()` coincida con `FinancialMovement[]`, sin validación de runtime. Riesgo: respuestas malformadas pueden fallar o producir resultados incorrectos sin diagnóstico específico.
- `backend/app/routes.py` usa validación de tipos y límites con `Query`, por ejemplo `limit` y `threshold`, pero no comprueba el orden entre `start_date` y `end_date`. `build_metrics_facets` indexa el primer y último elemento, por lo que requiere una lista no vacía; la ruta actual le pasa el generador de 360 elementos.
- `frontend/src/components/dashboard/profit-percent-chart.tsx` considera que no hay datos si todos los márgenes son cero, aunque existan puntos: riesgo de mostrar un estado vacío para datos válidos. `frontend/src/lib/financial-utils.ts` usa cero como margen cuando no hay ingresos.

### Testing

- `backend/tests/test_routes.py` utiliza pytest y `TestClient` para salud, filtros y rutas agregadas; `frontend/src/lib/financial-utils.test.ts` usa Vitest para KPIs, agrupación entre años y formato. En los archivos de pruebas accesibles no se observan pruebas de componentes o de integración real frontend-proxy-backend.
- Riesgo de fecha reproducido con Node: `new Date('2024-02-01')` produce 31 de enero local en `America/Los_Angeles`; `frontend/src/lib/financial-utils.ts` usa getters locales para agrupar por mes. La prueba existente en `frontend/src/lib/financial-utils.test.ts` no fija ni compara zonas horarias.
- El test de comparación en `backend/tests/test_routes.py` comprueba las claves de respuesta, no el valor de los cálculos; el test semanal solo comprueba que haya resultados. La semántica completa y los errores de fechas invertidas no quedan demostrados por esos casos.

### DX

- `frontend/package.json` ofrece `test`, `lint` y `build`; `backend/requirements.txt` incluye pytest y httpx sin versiones fijadas. `frontend/Dockerfile` usa `npm install` y `backend/Dockerfile` instala ese archivo: la reproducibilidad de dependencias no está garantizada por versiones fijas en ambos manifiestos.
- `docker-compose.yml` publica `5173`, `8000` y `5678`; `backend/Dockerfile` inicia debugpy en todas las interfaces y Uvicorn con recarga. Es una configuración de desarrollo cuya exposición requiere revisión antes de otros usos.
- `README.es.md` y `README.md` documentan el arranque con Compose; `verification.md` registra que el intento anterior falló por snapshots de BuildKit y que faltaban `pytest` y `vitest` en el host. La configuración vuelve a validar, pero eso no demuestra ejecución ni pruebas satisfactorias.

## 2026-12-10 — Verificación del health-check

- **Fase:** verificación del endpoint de salud.
- **Qué hice:** comprobé que `backend/app/routes.py` ya expone `GET /health`, registrado en `backend/app/main.py`, y reutilicé la prueba existente de `backend/tests/test_routes.py`; no añadí una ruta duplicada ni modifiqué el comportamiento de la aplicación.
- **Archivos creados o modificados:** solo `memory-bank/progress.md`.
- **Stack tecnológico en el que actué:** Python, FastAPI y pytest/TestClient; instalé temporalmente las dependencias de `backend/requirements.txt` en un entorno aislado que después eliminé.
- **Estado actual:** la prueba `test_health_endpoint_returns_ok` pasó y verificó HTTP 200 y `{"status": "ok"}` con Python 3.14 en el host. Emitió una advertencia de deprecación de Starlette sobre `httpx`; no se verificó el arranque con Docker ni se ejecutó el resto de la suite. El Dockerfile del backend usa Python 3.13.

## 2026-12-10 — Documentación del contexto del proyecto

- **Fase:** consolidación del banco de memoria.
- **Qué hice:** contrasté frontend, backend, configuración y registros de verificación; documenté el producto observado, el stack y el flujo de datos sin modificar la aplicación.
- **Archivos creados o modificados:** creados `memory-bank/productContext.md`, `memory-bank/techContext.md` y `memory-bank/systemPatterns.md`; actualizado `memory-bank/progress.md` conservando su historial.
- **Stack tecnológico en el que actué:** documentación de React, TypeScript, Vite, Tailwind CSS, Recharts, Python, FastAPI, Pydantic y Docker Compose.
- **Estado actual:** los tres documentos reflejan el código accesible y distinguen implementación de ejecución verificada; en esta fase no se ejecutaron pruebas ni se levantaron servicios.

## 2026-12-10 — Pruebas en contenedores

- **Fase:** verificación de frontend y backend con Compose.
- **Qué hice:** ejecuté las pruebas y el build en los contenedores activos y comprobé respuestas HTTP del frontend, la salud del backend y el proxy de la API.
- **Archivos modificados:** `verification.md` y `memory-bank/progress.md`.
- **Estado actual:** pasaron 15 pruebas de backend y 5 de frontend, así como el build del frontend. El backend emitió una advertencia de deprecación de Starlette/httpx y el build una advertencia de chunk superior a 500 kB. El frontend y `/api/metrics` a través del proxy respondieron HTTP 200; `/health` respondió `{"status":"ok"}`. No se verificó el renderizado ni el consumo de la API en el navegador.

## 2026-12-10 — Acceso al puerto de Codespaces

- **Problema:** Vite devolvía HTTP 403 para el host reenviado de Codespaces, aunque el frontend respondía en localhost.
- **Cambio:** Compose proporciona el nombre y dominio del Codespace a Vite, que permite solo el host reenviado del puerto 5173. Se actualizaron los README y las instrucciones de verificación.
- **Verificación:** con el frontend recreado, el host de Codespaces y `/api/metrics` respondieron HTTP 200 al probarlos localmente con la cabecera `Host` correspondiente; un host no autorizado respondió HTTP 403. También pasaron el build, las 5 pruebas y el lint del frontend. El build mantuvo la advertencia de chunk mayor de 500 kB. No se verificó el renderizado ni la conexión externa en el navegador.

## 2026-12-10 — Comprobación de puertos

- **Verificación:** los puertos 5173 y 8000 respondieron HTTP 200 para el frontend, el proxy y las rutas de salud, documentación y métricas. El proxy devolvió 360 movimientos. El puerto 5678 aceptó una conexión TCP, sin probar una sesión de depuración.
- **Acceso externo:** las URL reenviadas de 5173 y 8000 redirigieron a la autenticación de GitHub sin una sesión de navegador. No se verificaron el acceso autenticado ni el renderizado: no hay navegador automatizado instalado.
- **Pruebas:** pasaron las 15 pruebas de backend y 5 de frontend; el backend emitió la advertencia de deprecación de Starlette/httpx.

## 2026-12-10 — Validación del JSON de movimientos

- **Cambio:** el frontend valida la respuesta como `unknown` antes de calcular métricas: array, campos y literales del contrato, fecha de calendario válida e importe finito. Ante JSON inválido se mantiene el estado de error y se registra un diagnóstico sin datos financieros de la respuesta.
- **Reglas:** `.agents/rules/frontend-structure.md` guió la validación del contrato y el manejo de errores; `.agents/rules/testing-dx.md`, las pruebas de casos inválidos y límites; `.agents/rules/git-workflow.md`, la actualización de la documentación y este registro.
- **Archivos:** `frontend/src/App.tsx`, `frontend/src/lib/financial-api.ts`, `frontend/src/lib/financial-api.test.ts`, `memory-bank/systemPatterns.md` y `memory-bank/progress.md`.
- **Verificación:** `docker compose exec -T frontend npm test` pasó (19 pruebas); `npm run lint` y `npm run build` también pasaron en el contenedor. El build mantuvo la advertencia de chunk superior a 500 kB. Las pruebas cubren respuestas válidas y vacías, HTTP y JSON inválidos, campos, literales, fechas y números no finitos; no se verificó el renderizado en navegador.

## Estado actual y próximos pasos

### Qué funciona y qué está verificado

- Pasaron las 15 pruebas del backend y las 19 del frontend dentro de los contenedores, además del build del frontend.
- Los servicios de Compose estaban activos; el frontend y el proxy `/api/metrics` respondieron HTTP 200 y `/health` respondió `{"status":"ok"}`.
- El código implementa KPIs, gráficas y rutas de métricas en `frontend/src/App.tsx` y `backend/app/routes.py`; el renderizado y consumo de la API en el navegador siguen sin verificarse.

### Deuda técnica

- `frontend/src/App.tsx` muestra un período fijo que puede diferir de los datos generados; `frontend/src/lib/financial-utils.ts` puede agrupar una fecha de solo día en el mes anterior según la zona horaria.
- `frontend/src/components/dashboard/profit-percent-chart.tsx` puede presentar como vacío un conjunto de márgenes cero; `backend/app/routes.py` no valida el orden de fechas y usa `float` para importes.
- Los datos son simulados y no persisten en el flujo revisado (`backend/app/routes.py`, `docker-compose.yml`). Las dependencias Python no están fijadas en `backend/requirements.txt`; la prueba de salud reciente emitió una advertencia de deprecación de Starlette sobre `httpx`.

### Prioridades inmediatas propuestas

1. Verificar el renderizado y el consumo de datos en el navegador; los resultados actuales de pruebas y HTTP están documentados en `verification.md`.
2. Corregir y probar el período mostrado y la agrupación de fechas con diferentes zonas horarias, conforme a `.agents/rules/frontend-structure.md`.
3. Evaluar los demás casos límite y la precisión monetaria con pruebas enfocadas; decidir explícitamente si se necesita persistencia antes de introducir una base de datos (`backend/app/routes.py`).


## Revisión humana (Ariadna Lechin, 2026-12-10)
- Revisé el archivo de verificación: busqué varios archivos que menciona y sí existen en el proyecto. Los puertos que dice son los mismos que aparecen en Codespaces.
- Encendí la app con Docker. Arrancó bien y todas las pruebas salieron bien.
- La página no se abría en el navegador. El agente encontró la causa y la arregló, y yo revisé qué cambió.
- Revisé las reglas: hablan de partes reales de esta app, no son consejos generales que sirvan para cualquier proyecto.
- Confirmé un error que encontró el agente: el título del dashboard dice 2024, pero los datos son de 2025 y 2026.
- El historial tiene una entrada por cada fase, de la 1 a la 4.
- Conclusión: lo que generó la IA coincide con el proyecto real. Lo revisé y corregí lo que hacía falta.

## 2026-12-11 — Organización de ramas y especificaciones

- **Fase:** organización de ramas y documentación de especificaciones.
- **Qué hice:** comprobé las ramas y conservé `feature/frontend-specs`, que partía del mismo commit que `main`; incorporé el brief sin modificar su contenido.
- **Archivos creados o modificados:** `frontend/specs/pm-brief.md` y `memory-bank/progress.md`.
- **Stack:** Git y documentación Markdown.
- **Estado actual:** `main` permanece sin cambios; no se eliminan ramas ni se hace push. No se requieren pruebas de aplicación para estos cambios de documentación.

## 2026-12-11 — Fase 1: exploración de la API

- **Fase:** exploración de la API para las especificaciones del frontend.
- **Qué hice:** comprobé el brief y la rama, arranqué el backend con la imagen local y contrasté `/docs`, OpenAPI, respuestas `curl`, rutas y patrón de fetch; documenté contratos, desajustes y casos borde.
- **Archivos creados o modificados:** creado `frontend/specs/verification.md`; actualizado `memory-bank/progress.md`, sin modificar entradas anteriores.
- **Stack:** Docker Compose, FastAPI/OpenAPI, curl, React y TypeScript.
- **Estado actual:** `/docs` y los cuatro endpoints respondieron; se comprobaron límites y respuestas vacías. Las propuestas de resolución y las decisiones de negocio pendientes están documentadas; no se creó código de producto ni tipos, ni se hizo commit o push.

## 2026-12-11 — Fase 2: tipos de las especificaciones

- **Fase:** definición de tipos TypeScript para la API.
- **Qué hice:** contrasté `/docs`, OpenAPI y la verificación existente; definí respuestas y parámetros con documentación de límites y diferencias respecto al PM.
- **Archivos creados o modificados:** creados `frontend/specs/api-types.ts` y `frontend/specs/param-types.ts`; actualizado `memory-bank/progress.md`.
- **Stack:** TypeScript, FastAPI/OpenAPI y Docker Compose.
- **Estado actual:** la compilación estricta pasó en el contenedor con `--ignoreConfig`, necesario con TypeScript 6 al indicar archivos; el comando solicitado sin esa opción produjo TS5112. La terminal local no tenía TypeScript instalado. La búsqueda de `any` y `object` no encontró coincidencias; no se hizo commit ni push.

## 2026-12-11 — Fase 3: especificación de componentes

- **Fase:** diseño documental de componentes del frontend.
- **Qué hice:** documenté props, endpoints, estados y casos borde para el filtro, las alertas y la comparativa; respondí las seis dudas con propuestas pendientes de confirmar con el PM.
- **Archivos creados o modificados:** creado `frontend/specs/components.md`; actualizado `memory-bank/progress.md`, conservando las entradas anteriores.
- **Stack:** documentación Markdown y tipos TypeScript de las specs; contrato FastAPI/OpenAPI.
- **Estado actual:** las decisiones y cálculos de interfaz son propuestas, no implementación; no se modificó código de producto ni se hizo commit o push.

## 2026-12-11 — Fase 3: revisión de la especificación de componentes

- **Fase:** especificación documental de componentes.
- **Qué hice:** revisé la especificación existente frente al brief, la verificación y los tipos; precisé los rangos sin intersección, la validación del umbral y la distinción entre ingresos cero y ausencia de movimientos.
- **Archivos creados o modificados:** actualizado `frontend/specs/components.md` y añadida esta entrada a `memory-bank/progress.md`, sin alterar las anteriores.
- **Stack:** Markdown, tipos TypeScript y contrato FastAPI.
- **Estado actual:** las seis decisiones siguen pendientes de confirmación del PM; no se modificó código de producto ni se hizo commit o push. No se ejecutaron pruebas de aplicación para esta revisión documental.

## 2026-12-11 — Fase 4: README del contrato de datos

- **Fase:** documentación del contrato de datos del frontend.
- **Qué hice:** renombré el componente documentado a `DateRangePicker` sin cambiar el tipo `DateRangeFilter`; documenté endpoints, tipos, parámetros, cálculos, casos límite y decisiones pendientes.
- **Archivos creados o modificados:** creado `frontend/specs/README.md`; actualizados `frontend/specs/components.md` y `memory-bank/progress.md`, conservando las entradas anteriores.
- **Stack:** Markdown, TypeScript y Docker Compose.
- **Estado actual:** pasaron en Docker `npx tsc --noEmit --strict --ignoreConfig specs/api-types.ts specs/param-types.ts` y `npx tsc --noEmit`. El segundo usa la configuración raíz sin archivos directos y no comprueba por sí solo los proyectos referenciados. No se modificó código de producto ni se hizo commit o push.

## 2026-12-11 — Corrección de las especificaciones tras lectura en frío

- **Fase:** revisión del contrato y de las especificaciones del frontend.
- **Qué hice:** añadí tipos para errores 422, alertas calculadas y parámetros de métricas; documenté reglas comunes y armonicé el tratamiento de facetas, alertas, errores parciales y gráficos sin ingresos.
- **Archivos creados o modificados:** actualizados `frontend/specs/api-types.ts`, `frontend/specs/param-types.ts`, `frontend/specs/README.md`, `frontend/specs/components.md`, `frontend/specs/verification.md` y `memory-bank/progress.md`.
- **Stack:** TypeScript, Markdown y Docker Compose.
- **Estado actual:** `docker compose run --rm frontend npx tsc --noEmit --strict --ignoreConfig specs/api-types.ts specs/param-types.ts` pasó; las reglas de interfaz son propuestas pendientes del PM. No se modificó código de producto ni se hizo commit o push.