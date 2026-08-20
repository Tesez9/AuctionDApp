from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Auction, Bid, User
from ..schemas import StatisticsOut

router = APIRouter(prefix="/statistics", tags=["Statistics"])


@router.get("", response_model=StatisticsOut)
def get_statistics(db: Session = Depends(get_db)):
    total_users = db.query(func.count(User.wallet_address)).scalar() or 0
    blocked_users = db.query(func.count(User.wallet_address)).filter(User.status == "blocked").scalar() or 0
    total_auctions = db.query(func.count(Auction.id)).scalar() or 0
    total_bids = db.query(func.count(Bid.id)).scalar() or 0
    total_volume = db.query(func.coalesce(func.sum(Bid.amount_eth), 0.0)).scalar() or 0.0

    return StatisticsOut(
        total_users=total_users,
        total_auctions=total_auctions,
        total_bids=total_bids,
        total_volume_eth=round(float(total_volume), 6),
        blocked_users=blocked_users,
    )
