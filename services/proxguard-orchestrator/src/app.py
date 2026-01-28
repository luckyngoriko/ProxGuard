from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import health, cli, runs, releases, audit, services, whoami

app = FastAPI(title="ProxGuard Orchestrator", version="1.0.0")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1")
app.include_router(cli.router, prefix="/api/v1")
app.include_router(runs.router, prefix="/api/v1")
app.include_router(releases.router, prefix="/api/v1")
app.include_router(audit.router, prefix="/api/v1")
app.include_router(services.router, prefix="/api/v1")
app.include_router(whoami.router, prefix="/api/v1")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
