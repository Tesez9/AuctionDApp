from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Bid, User
from ..schemas import BidCreate, BidOut

router = APIRouter(tags=["Bids"])


@router.post("/bids", response_model=BidOut)
def record_bid(bid: BidCreate, db: Session = Depends(get_db)):
    """Called by the frontend right after `contract.placeBid(...)` is
    confirmed. The transaction hash is unique, so a page refresh / MetaMask
    retry can safely call this twice without duplicating history rows."""
    bidder = bid.bidder.lower()

    existing = db.query(Bid).filter(Bid.transaction_hash == bid.transaction_hash).first()
    if existing:
        return existing

    if not db.query(User).filter(User.wallet_address == bidder).first():
        db.add(User(wallet_address=bidder))
        db.commit()

    db_bid = Bid(**{**bid.model_dump(), "bidder": bidder})
    db.add(db_bid)
    db.commit()
    db.refresh(db_bid)
    return db_bid


@router.get("/auctions/{contract_auction_id}/bids", response_model=list[BidOut])
def get_auction_bids(contract_auction_id: int, db: Session = Depends(get_db)):
    return (
        db.query(Bid)
        .filter(Bid.contract_auction_id == contract_auction_id)
        .order_by(Bid.amount_eth.desc(), Bid.created_at.desc())
        .all()
    )


@router.get("/users/{wallet}/bids", response_model=list[BidOut])
def get_user_bids(wallet: str, db: Session = Depends(get_db)):
    return (
        db.query(Bid)
        .filter(Bid.bidder == wallet.lower())
        .order_by(Bid.created_at.desc())
        .all()
    )
