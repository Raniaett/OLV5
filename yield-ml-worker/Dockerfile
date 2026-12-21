FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY yield-ml-worker/requirements.txt .
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt

COPY yield-ml-worker/ ./

RUN mkdir -p /app/artifacts /app/data/raw /app/data/processed

EXPOSE 8090

HEALTHCHECK --interval=20s --timeout=5s --retries=5 --start-period=30s \
  CMD curl -fsS http://localhost:8090/health || exit 1

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8090"]
