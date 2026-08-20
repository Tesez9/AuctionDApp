from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.sql import func
from .database import Base


class User(Base):
    __tablename__ = "users"

    wallet_address = Column(String, primary_key=True, index=True)
    role = Column(String, default="participant") 
    status = Column(String, default="active") 
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Auction(Base):
    __tablename__ = "auctions"

    id = Column(Integer, primary_key=True, index=True)
    contract_auction_id = Column(Integer, unique=True, index=True)
    title = Column(String, index=True)
    description = Column(String)
    seller = Column(String, ForeignKey("users.wallet_address"))
    image_cid = Column(String)
    metadata_cid = Column(String)
    start_price_eth = Column(Float, nullable=True)
    minimum_increment_eth = Column(Float, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Bid(Base):
    __tablename__ = "bids"

    id = Column(Integer, primary_key=True, index=True)
    contract_auction_id = Column(Integer, index=True)
    bidder = Column(String, ForeignKey("users.wallet_address"), index=True)
    amount_eth = Column(Float)
    transaction_hash = Column(String, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    wallet = Column(String, ForeignKey("users.wallet_address"), index=True)
    tx_hash = Column(String, unique=True)
    type = Column(String) 
    amount_eth = Column(Float, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
