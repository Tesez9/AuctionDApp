from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class UserCreate(BaseModel):
    wallet_address: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wallet_address: str
    role: str
    status: str
    created_at: datetime


class AuctionCreate(BaseModel):
    contract_auction_id: int
    title: str
    description: str
    seller: str
    image_cid: str
    metadata_cid: str
    start_price_eth: Optional[float] = None
    minimum_increment_eth: Optional[float] = None


class AuctionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    contract_auction_id: int
    title: str
    description: Optional[str] = None
    seller: str
    image_cid: Optional[str] = None
    metadata_cid: Optional[str] = None
    start_price_eth: Optional[float] = None
    minimum_increment_eth: Optional[float] = None
    created_at: datetime


class BidCreate(BaseModel):
    contract_auction_id: int
    bidder: str
    amount_eth: float
    transaction_hash: str


class BidOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    contract_auction_id: int
    bidder: str
    amount_eth: float
    transaction_hash: str
    created_at: datetime


class StatisticsOut(BaseModel):
    total_users: int
    total_auctions: int
    total_bids: int
    total_volume_eth: float
    blocked_users: int
