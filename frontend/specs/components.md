# Especificación de componentes

Fuentes: [pedido del PM](./pm-brief.md), [verificación de la API y dudas](./verification.md), [tipos de respuesta](./api-types.ts) y [tipos de parámetros](./param-types.ts). Los componentes y cálculos descritos son propuestas, no implementación existente.

Los tipos de las props se refieren a los archivos de specs. Las funciones de cambio usan esos mismos tipos para su argumento. Las fechas son de calendario `YYYY-MM-DD`; no deben desplazarse por zona horaria. El contenedor conserva el último rango válido y lo comparte con los componentes que correspondan. Las [reglas comunes](./README.md#reglas-comunes) completan estos estados y son propuestas pendientes de confirmar con el PM.

## Funcionalidad 1 — Filtro de rango de fechas

### DateRangePicker

Permite seleccionar fechas opcionales y muestra el rango global disponible como referencia.

| Nombre | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `value` | `DateRangeFilter` | Sí | Último rango válido aplicado; `{}` representa todo el historial. |
| `onChange` | `(value: DateRangeFilter) => void` | Sí | Comunica al contenedor un rango válido para actualizar los datos. |

**Endpoint:** `GET /api/metrics/facets`, sin parámetros; la respuesta es `FacetsResponse`. El contenedor usa `GET /api/metrics` con `start_date` y/o `end_date` del rango válido para actualizar los KPIs y gráficas actuales. Los extremos son inclusivos y se omiten los campos vacíos.

**Estados:**

- **Cargando:** los inputs permanecen visibles y se indica que se consulta el rango disponible.
- **Error:** si facets falla o contiene fechas inválidas, se muestra el error, se oculta la referencia y los inputs siguen funcionando; un fallo al actualizar los datos se muestra por separado, sin presentarlo como resultado vacío.
- **Vacío:** con ambos inputs vacíos se indica que se usa todo el historial; si el rango válido no devuelve movimientos, el dashboard muestra que no hay datos para ese rango.
- **Con datos:** se muestran ambos inputs, las fechas seleccionadas y `min_date`–`max_date` de facets como referencia global.

**Casos borde:** una fecha inválida o un inicio posterior al fin muestra un aviso y no aplica ese rango; el input conserva lo escrito y el usuario puede corregirlo sin perder el último rango válido. Las fechas fuera del historial no se ajustan y pueden producir cero resultados. Facets no tiene respuesta vacía documentada y el backend actual puede fallar con un dataset realmente vacío: mostrar el error de referencia y mantener los inputs operativos.

## Funcionalidad 2 — Tabla de alertas de anomalías

### AlertsTable

Permite ajustar el umbral y muestra los meses cuyo gasto supera la media móvil propuesta de los tres meses anteriores.

| Nombre | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `params` | `AlertsParams` | Sí | Rango y umbral aplicados; el umbral inicial es `0.3` y la agrupación de esta vista es `month`. |
| `onChange` | `(value: AlertsParams) => void` | Sí | Comunica un umbral válido conservando el rango compartido. |
| `facets` | `FacetsResponse` | No | Rango global validado para determinar los límites disponibles; si falta no se pueden calcular alertas. |

**Endpoint:** `GET /api/metrics` con `start_date` y `end_date` del rango, sin filtro de operación para reconocer los meses con movimientos. En el cliente se suman los gastos (`operation_type=outcome`) por mes y se calculan media e incremento. No se usa `GET /api/metrics/alerts` para construir esta tabla: su media incluye todos los períodos anteriores y no cumple la ventana solicitada. `AlertsParams` describe opciones existentes de esa ruta; `threshold` y `group_by` no se envían a `metrics`. Esta vista no expone filtro de negocio.

**Cálculo propuesto, pendiente de confirmar con el PM:**

1. El intervalo efectivo es la intersección del rango aplicado con `min_date`–`max_date` de facets; se consideran meses de calendario dentro de ese intervalo. Si no hay intersección, no hay meses que comparar. Los meses sin movimientos o sin gastos aportan cero.
2. Solo se compara un mes cuando sus tres meses de calendario inmediatamente anteriores están completos dentro del intervalo efectivo y por tanto dentro del rango seleccionado. No se consulta historial anterior al rango seleccionado; el mes evaluado puede ser parcial y debe indicarse mediante `is_partial`.
3. La media es la suma de esos tres totales dividida entre tres. Si la media es cero, no se calcula un ratio ni se genera una alerta porcentual; se indica que la comparación no está disponible.
4. Si la media es positiva, el ratio es `(gasto actual - media) / media`; se muestra como porcentaje multiplicándolo por 100. Se propone alertar cuando el ratio es estrictamente mayor que el umbral, como en la API.

Las filas calculadas usan `ClientAlertRow[]`, **derivadas en el cliente**, no `AlertsResponse` ni la respuesta de `/alerts`; su `baseline_average` representa la media de tres meses propuesta, no la media histórica de la API. `is_partial` es `true` si el mes evaluado no está completo dentro del intervalo efectivo.

**Estados:**

- **Cargando:** se muestra un indicador en la zona de la tabla y el umbral actual mientras se consultan movimientos o facets.
- **Error:** se explica que no se pudieron cargar o validar los movimientos o las fechas de facets necesarias para calcular; no se presenta el fallo como ausencia de alertas. Los inputs de fecha permanecen operativos.
- **Vacío:** se muestra «No hay alertas para el rango y umbral seleccionados».
- **Con datos:** tabla con período, gasto registrado, media móvil e incremento porcentual, y el input del umbral.

**Casos borde:** sin movimientos se muestra estado vacío; un umbral vacío, no numérico o fuera de `0.01`–`1.0` muestra lo escrito y un aviso, y conserva el último valor válido, aunque la API acepte `0` o valores superiores a `1`. Con menos de tres meses completos o media cero no se inventa un porcentaje ni aparece alerta para ese mes; se explica que no se pudo comparar, incluso si hay otras filas con alertas.

## Funcionalidad 3 — Vista comparativa B2B vs B2C

### BusinessComparisonView

Compara los ingresos de B2B y B2C mediante dos tablas de categorías y un gráfico de totales.

| Nombre | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `range` | `DateRangeFilter` | Sí | Rango inclusivo de la comparativa; vacío significa todo el historial. |
| `onRangeChange` | `(value: DateRangeFilter) => void` | Sí | Comunica un rango válido desde el filtro reutilizado. |

**Endpoints y parámetros:**

- `GET /api/metrics/facets`, sin parámetros, para el catálogo global y las fechas de referencia del filtro.
- `GET /api/metrics/categories/top` dos veces con `operation_type=income`, `limit=5`, `business_type=B2B` o `B2C`, y las fechas opcionales del rango. Cada respuesta es `TopCategoriesResponse`; los parámetros corresponden a `TopCategoriesParams`.
- `GET /api/metrics` con `operation_type=income` y las fechas opcionales. Se separan los movimientos por su campo `business_type` en el cliente; ese endpoint no declara dicho filtro. Se suman **todos** los ingresos de cada grupo para el gráfico y los denominadores, no solo las categorías del top.

Facets no relaciona categorías con grupos: sus `categories` son un catálogo global. Las categorías de ingreso realmente presentes en cada grupo y rango se identifican con los movimientos filtrados. Las tablas muestran únicamente las categorías devueltas por cada top, incluso con importe cero, y calculan `total_amount / total de ingresos del grupo * 100`; las categorías fuera del top cuentan en el total pero no aparecen en la tabla. El porcentaje es derivado, no un campo de la API. Se aceptan diferencias mínimas de redondeo entre la suma del top y el total, sin corregirlas.

**Estados:**

- **Cargando:** indicadores en las tablas y el gráfico mientras se obtienen sus datos; el filtro indica la carga de facets.
- **Error:** si falla el top de un grupo, solo esa tabla muestra el error; la otra conserva sus datos. El gráfico muestra error si faltan uno o ambos totales de `metrics`, no por el fallo de un top cuando ambos totales están disponibles. Si falla `metrics`, no se presentan porcentajes ni totales incompletos como válidos.
- **Vacío:** cada grupo sin movimientos de ingreso muestra un mensaje en su tabla. Todo grupo con total cero muestra en el gráfico una barra en cero con la etiqueta «Sin ingresos», también si ambos totales son cero. Si hay movimientos de importe cero, se muestran las filas devueltas por el top y el porcentaje no disponible.
- **Con datos:** dos tablas en paralelo con categoría, importe y porcentaje; debajo, un gráfico de los ingresos totales de ambos grupos.

**Casos borde:** con menos de cinco categorías se muestran solo las existentes, sin filas inventadas; con total cero no se divide y se muestra el porcentaje como no disponible; si el rango no devuelve movimientos se muestran los estados vacíos correspondientes.

## Decisiones

Cada decisión de esta tabla es **propuesta, pendiente de confirmar con el PM**.

| Duda | Decisión propuesta | Por qué |
|---|---|---|
| ¿Qué ocurre si el inicio es posterior al fin? | Mostrar aviso y conservar el último rango válido; no enviar el rango invertido. **Propuesta, pendiente de confirmar con el PM.** | La API devuelve `[]` en vez de indicar que el rango es inválido. |
| ¿La referencia de fechas cambia al filtrar? | Mostrar el mínimo y máximo globales de facets cuando sean válidos; ocultarlos si falla. **Propuesta, pendiente de confirmar con el PM.** | Facets no acepta filtros y devuelve el rango del historial. |
| ¿Media de tres períodos o media de la API? | Calcular en frontend la media móvil de los tres meses de calendario anteriores. **Propuesta, pendiente de confirmar con el PM.** | Es lo que pide el brief; la API usa todos los períodos anteriores. |
| ¿Puede haber alerta sin tres meses anteriores al principio del rango? | No; exigir tres meses completos dentro del intervalo efectivo y explicar que no hay base suficiente. **Propuesta, pendiente de confirmar con el PM.** | Evita llamar media de tres a una media con menos observaciones. |
| ¿Sobre qué total se calcula el porcentaje? | Sobre todos los ingresos del grupo dentro del rango, no solo el top cinco. **Propuesta, pendiente de confirmar con el PM.** | El brief dice porcentaje sobre el total del grupo. |
| ¿Qué mostrar si hay menos de cinco categorías? | Mostrar únicamente las disponibles, sin completar filas ficticias. **Propuesta, pendiente de confirmar con el PM.** | El endpoint puede devolver menos de cinco resultados reales. |

## Resumen de casos borde

1. **Filtro:** inicio posterior al fin o fecha inválida: aviso y último rango válido, sin interpretar `[]` como validación.
2. **Alertas:** umbral fuera de `0.01`–`1.0`, menos de tres meses completos o media cero: avisar y no generar un porcentaje inválido.
3. **Comparativa:** menos de cinco categorías o total del grupo cero: mostrar solo filas reales y no dividir entre cero.
4. **Las tres funcionalidades:** un rango sin movimientos produce estados vacíos explícitos; en la comparativa el gráfico mantiene las barras a cero con «Sin ingresos». Un fallo de API se muestra como error, no como vacío.
