FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir fastapi uvicorn[standard] pydantic psycopg2-binary httpx
COPY libs /app/libs
COPY services/proxguard-orchestrator/src /app/src
ENV PYTHONPATH=/app:/app/libs
EXPOSE 8081
CMD ["uvicorn", "src.app:app", "--host", "0.0.0.0", "--port", "8081"]
