FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir fastapi uvicorn[standard] pydantic psycopg[binary] pyyaml
COPY libs /app/libs
COPY services/proxguard-simulation/src /app/src
ENV PYTHONPATH=/app:/app/libs
EXPOSE 8082
CMD ["uvicorn", "src.app:app", "--host", "0.0.0.0", "--port", "8082"]
