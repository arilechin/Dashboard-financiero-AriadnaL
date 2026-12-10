# Nombre: Convenciones del backend

## Alcance

`backend/app/`, su contrato HTTP y las pruebas relacionadas en `backend/tests/`.

## Justificación

`backend/app/main.py` registra un `APIRouter`; `backend/app/routes.py` reúne modelos Pydantic, rutas y funciones de cálculo. La API y el frontend mantienen por separado el contrato de movimientos.

## Guía específica del proyecto

- Define las rutas en el router registrado por `backend/app/main.py` y usa tipos, `Query` y `response_model` como en `get_metrics` de `backend/app/routes.py`.
- Conserva los nombres del contrato HTTP en `snake_case` y sus literales existentes: por ejemplo, `create_date`, `operation_type`, `income` y `outcome` en `FinancialMovement`. Si cambia el contrato, actualiza también `frontend/src/lib/financial-types.ts`, los consumidores y las pruebas.
- Reutiliza las funciones de filtro y agregación existentes cuando corresponda; `get_metrics_summary` utiliza `filter_movements` y `summarize_movements`. Conserva los límites inclusivos de fechas cubiertos por `test_filter_movements_by_date_includes_range_edges` en `backend/tests/test_routes.py`.
- No presentes los movimientos como persistidos: los endpoints actuales llaman a `generate_mock_movements(seed=42)` y no hay base de datos configurada en `docker-compose.yml`. El generador usa `date.today()` y el estado global de `random`; considera ambos al probar cambios.
- Para nuevas validaciones o cambios de comportamiento, informa explícitamente los errores y prueba entradas inválidas y límites. En particular, los endpoints actuales no comprueban que `start_date <= end_date`; no interpretes un resultado vacío como validación.
- Evalúa precisión y redondeo antes de cambiar cálculos monetarios: `FinancialMovement.amount` es `float` y las agregaciones redondean en `backend/app/routes.py`. Mantén explícito cualquier cambio de contrato o semántica.
