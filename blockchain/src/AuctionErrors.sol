// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

library AuctionErrors {
    function startPriceMustBePositive() internal pure {
        revert("Start price must be > 0");
    }

    function auctionEnded() internal pure {
        revert("Auction ended");
    }

    function auctionExpired() internal pure {
        revert("Auction expired");
    }

    function bidTooLow() internal pure {
        revert("Bid too low");
    }

    function sellerCannotBid() internal pure {
        revert("Seller cannot bid");
    }

    function noFundsToWithdraw() internal pure {
        revert("No funds to withdraw");
    }

    function transferFailed() internal pure {
        revert("Transfer failed");
    }

    function auctionAlreadyEnded() internal pure {
        revert("Already ended");
    }

    function auctionNotExpiredYet() internal pure {
        revert("Auction not expired yet");
    }

    function sellerTransferFailed() internal pure {
        revert("Seller transfer failed");
    }
}
