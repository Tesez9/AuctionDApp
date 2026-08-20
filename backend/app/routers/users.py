import os

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..dependencies import require_owner
from ..models import User
from ..schemas import UserCreate, UserOut

router = APIRouter(prefix="/users", tags=["Users"])

PLATFORM_OWNER = os.getenv("PLATFORM_OWNER_ADDRESS", "").lower()


@router.post("", response_model=UserOut)
def register_or_get_user(user: UserCreate, db: Session = Depends(get_db)):
    """Called right after MetaMask connects. Creates the wallet's row on
    first sight, otherwise just returns the existing one (and their role/
    block status, which the frontend uses to gate the UI)."""
    wallet = user.wallet_address.lower()
    is_owner = bool(PLATFORM_OWNER) and wallet == PLATFORM_OWNER
    role = "owner" if is_owner else "participant"

    db_user = db.query(User).filter(User.wallet_address == wallet).first()
    if db_user:
        if db_user.role != role:
            db_user.role = role
            db.commit()
            db.refresh(db_user)
        return db_user

    new_user = User(wallet_address=wallet, role=role)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.get("", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    """Used by the Owner /users page."""
    return db.query(User).order_by(User.created_at.desc()).all()


@router.get("/{wallet}", response_model=UserOut)
def get_user(wallet: str, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.wallet_address == wallet.lower()).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user


@router.patch("/{wallet}/block", response_model=UserOut)
def block_user(wallet: str, db: Session = Depends(get_db), _owner: str = Depends(require_owner)):
    db_user = db.query(User).filter(User.wallet_address == wallet.lower()).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    db_user.status = "blocked"
    db.commit()
    db.refresh(db_user)
    return db_user


@router.patch("/{wallet}/unblock", response_model=UserOut)
def unblock_user(wallet: str, db: Session = Depends(get_db), _owner: str = Depends(require_owner)):
    db_user = db.query(User).filter(User.wallet_address == wallet.lower()).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    db_user.status = "active"
    db.commit()
    db.refresh(db_user)
    return db_user
