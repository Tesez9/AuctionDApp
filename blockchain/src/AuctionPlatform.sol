// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status;

    constructor() {
        _status = _NOT_ENTERED;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }
}

contract AuctionPlatform is ReentrancyGuard {
    address public platformOwner;
    uint256 public platformFeePercentage = 2;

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

    uint256 public auctionCount;
    mapping(uint256 => Auction) public auctions;
    mapping(address => uint256) public pendingReturns;

    event AuctionCreated(uint256 indexed id, address indexed seller, uint256 startPrice, uint256 endTime);
    event HighestBidIncreased(uint256 indexed id, address indexed bidder, uint256 amount);
    event AuctionEnded(uint256 indexed id, address indexed winner, uint256 amount);
    event Withdrawal(address indexed user, uint256 amount);

    constructor() {
        platformOwner = msg.sender;
    }

    function createAuction(
        string memory _metadataCID,
        uint256 _startPrice,
        uint256 _minimumIncrement,
        uint256 _durationMinutes
    ) external returns (uint256) {
        require(_startPrice > 0, "Start price must be > 0");
        auctionCount++;
        uint256 endTime = block.timestamp + (_durationMinutes * 1 minutes);

        auctions[auctionCount] = Auction({
            id: auctionCount,
            seller: msg.sender,
            metadataCID: _metadataCID,
            startPrice: _startPrice,
            minimumIncrement: _minimumIncrement,
            highestBid: 0,
            highestBidder: address(0),
            endTime: endTime,
            active: true
        });

        emit AuctionCreated(auctionCount, msg.sender, _startPrice, endTime);
        return auctionCount;
    }

    function placeBid(uint256 _auctionId) external payable nonReentrant {
        Auction storage auction = auctions[_auctionId];
        require(auction.active, "Auction ended");
        require(block.timestamp < auction.endTime, "Auction expired");

        uint256 requiredBid =
            auction.highestBid == 0 ? auction.startPrice : auction.highestBid + auction.minimumIncrement;

        require(msg.value >= requiredBid, "Bid too low");
        require(msg.sender != auction.seller, "Seller cannot bid");

        if (auction.highestBidder != address(0)) {
            pendingReturns[auction.highestBidder] += auction.highestBid;
        }

        auction.highestBidder = msg.sender;
        auction.highestBid = msg.value;

        emit HighestBidIncreased(_auctionId, msg.sender, msg.value);
    }

    function withdrawBid() external nonReentrant {
        uint256 amount = pendingReturns[msg.sender];
        require(amount > 0, "No funds to withdraw");
        pendingReturns[msg.sender] = 0;
        (bool success,) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");
        emit Withdrawal(msg.sender, amount);
    }

    function endAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        require(auction.active, "Already ended");
        require(block.timestamp >= auction.endTime, "Auction not expired yet");

        auction.active = false;

        if (auction.highestBidder != address(0)) {
            uint256 fee = (auction.highestBid * platformFeePercentage) / 100;
            uint256 sellerAmount = auction.highestBid - fee;

            (bool success,) = payable(auction.seller).call{value: sellerAmount}("");
            require(success, "Seller transfer failed");

            emit AuctionEnded(_auctionId, auction.highestBidder, auction.highestBid);
        } else {
            emit AuctionEnded(_auctionId, address(0), 0);
        }
    }
}
