FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir fastapi uvicorn[standard] pydantic psycopg[binary] httpx pyyaml
COPY src /app/src
EXPOSE 8081
CMD ["uvicorn", "src.app:app", "--host", "0.0.0.0", "--port", "8081"]
