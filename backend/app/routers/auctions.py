from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Auction, Bid, User
from ..schemas import AuctionCreate, AuctionOut

router = APIRouter(prefix="/auctions", tags=["Auctions"])


@router.post("", response_model=AuctionOut)
def create_auction_record(auction: AuctionCreate, db: Session = Depends(get_db)):
    """Called by the frontend right after `contract.createAuction(...)` is
    confirmed on-chain. This only indexes the metadata (title, description,
    IPFS CIDs) for fast listing/search — the seller, price, increment,
    deadline and status all live on the contract and are re-read from there
    whenever it matters financially."""
    seller = auction.seller.lower()

    if not db.query(User).filter(User.wallet_address == seller).first():
        db.add(User(wallet_address=seller, role="organizer"))
        db.commit()

    payload = {**auction.model_dump(), "seller": seller}

    stale = db.query(Auction).filter(Auction.contract_auction_id == payload["contract_auction_id"]).first()
    if stale:
        db.query(Bid).filter(Bid.contract_auction_id == payload["contract_auction_id"]).delete()
        db.delete(stale)
        db.commit()

    db_auction = Auction(**payload)
    db.add(db_auction)
    db.commit()
    db.refresh(db_auction)
    return db_auction


@router.get("", response_model=list[AuctionOut])
def get_all_auctions(seller: str | None = None, db: Session = Depends(get_db)):
    q = db.query(Auction)
    if seller:
        q = q.filter(Auction.seller == seller.lower())
    return q.order_by(Auction.created_at.desc()).all()


@router.get("/{contract_auction_id}", response_model=AuctionOut)
def get_auction(contract_auction_id: int, db: Session = Depends(get_db)):
    db_auction = (
        db.query(Auction).filter(Auction.contract_auction_id == contract_auction_id).first()
    )
    if not db_auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    return db_auction
