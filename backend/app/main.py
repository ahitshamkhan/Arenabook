from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import health
from app.core.config import settings
from app.core.csrf import csrf_protect
from app.core.errors import register_error_handlers
from app.modules.accounts import router as accounts

app = FastAPI(title="ArenaBook API")

# Middleware added later runs first, so CORS stays outermost.
app.middleware("http")(csrf_protect)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)

app.include_router(health.router, prefix="/api/v1")
app.include_router(accounts.router, prefix="/api/v1")
