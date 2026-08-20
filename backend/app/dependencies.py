import os
from fastapi import Header, HTTPException


def require_owner(x_wallet_address: str = Header(..., alias="X-Wallet-Address")):
    """Very small guard for Owner-only endpoints (block/unblock users, etc).

    There is no on-chain blocklist in AuctionPlatform.sol, so the platform's
    single moderation lever lives here in the API. The frontend sends the
    connected wallet in the `X-Wallet-Address` header; we compare it against
    PLATFORM_OWNER_ADDRESS from the environment, which should be set to the
    same address returned by the contract's `platformOwner()` view.

    This is intentionally simple (no signatures) — good enough for the exam
    setup on a local Anvil network, not meant as production-grade auth.
    """
    owner = os.getenv("PLATFORM_OWNER_ADDRESS", "")
    if not owner or x_wallet_address.lower() != owner.lower():
        raise HTTPException(status_code=403, detail="Owner-only endpoint")
    return x_wallet_address.lower()
