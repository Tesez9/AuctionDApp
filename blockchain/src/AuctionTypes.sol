// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

abstract contract AuctionTypes {
    struct Auction {
        uint256 id;
        address seller;
        string metadataCID;
        uint256 startPrice;
        uint256 minimumIncrement;
        uint256 highestBid;
        address highestBidder;
        uint256 endTime;
        bool active;
    }
}
