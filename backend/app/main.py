from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import Base, engine
from .routers import auctions, bids, files, statistics, users

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Auction API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(auctions.router)
app.include_router(bids.router)
app.include_router(files.router)
app.include_router(statistics.router)


@app.get("/", tags=["Health"])
def health():
    return {"status": "ok"}
