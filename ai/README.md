# Dịch vụ AI

FastAPI hiện phục vụ GET /health. Luồng trợ lý và hợp đồng dự kiến nằm trong [kiến trúc](../docs/architecture.md). Compose chỉ dựng thư mục này.

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m uvicorn app.nha_thuoc:app --port 8000
```
