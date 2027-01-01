FROM python:3.12-slim
WORKDIR /srv
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt requirements-doc-don.txt requirements-vietocr.txt ./
RUN pip install --no-cache-dir -r requirements.txt -r requirements-doc-don.txt \
 && pip install --no-cache-dir --no-deps -r requirements-vietocr.txt
COPY app/__init__.py app/nha_thuoc.py app/intake.py app/doc_don.py app/ghep_don.py ./app/
COPY app/don_thuoc/ ./app/don_thuoc/
RUN useradd --create-home ml
USER ml
EXPOSE 8000
CMD ["uvicorn", "app.nha_thuoc:app", "--host", "0.0.0.0", "--port", "8000"]
