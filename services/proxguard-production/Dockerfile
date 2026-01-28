FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir psycopg2-binary pydantic
COPY libs /app/libs
COPY services/proxguard-production/src /app
ENV PYTHONPATH=/app:/app/libs
EXPOSE 8083
CMD ["python", "app.py"]
