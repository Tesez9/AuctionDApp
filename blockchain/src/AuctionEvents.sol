// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

abstract contract AuctionEvents {
    event AuctionCreated(uint256 indexed id, address indexed seller, uint256 startPrice, uint256 endTime);
    event HighestBidIncreased(uint256 indexed id, address indexed bidder, uint256 amount);
    event AuctionEnded(uint256 indexed id, address indexed winner, uint256 amount);
    event Withdrawal(address indexed user, uint256 amount);
}
