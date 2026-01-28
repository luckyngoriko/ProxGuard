FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir requests
COPY src /app/src
ENTRYPOINT ["python","/app/src/cli.py"]
