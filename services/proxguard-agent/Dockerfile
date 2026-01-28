FROM python:3.12-slim

WORKDIR /app

# Install Docker CLI for runtime management
RUN apt-get update && apt-get install -y --no-install-recommends \
    docker.io \
    curl \
    && rm -rf /var/lib/apt/lists/*

RUN pip install --no-cache-dir fastapi uvicorn[standard] docker

COPY src /app/src

EXPOSE 8084

CMD ["uvicorn", "src.app:app", "--host", "0.0.0.0", "--port", "8084"]
