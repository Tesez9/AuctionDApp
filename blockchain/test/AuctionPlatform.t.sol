// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/AuctionPlatform.sol";

contract AuctionPlatformTest is Test {
    AuctionPlatform public platform;
    address public seller = address(0x1);
    address public bidder1 = address(0x2);
    address public bidder2 = address(0x3);

    function setUp() public {
        platform = new AuctionPlatform();
        vm.deal(seller, 10 ether);
        vm.deal(bidder1, 10 ether);
        vm.deal(bidder2, 10 ether);
    }

    function testCreateAuction() public {
        vm.prank(seller);
        uint256 id = platform.createAuction("QmTestCID", 1 ether, 0.1 ether, 60);
        assertEq(id, 1);

        (uint256 auctionId, address aSeller, string memory cid, uint256 startPrice,,,,, bool active) =
            platform.auctions(1);

        assertEq(auctionId, 1);
        assertEq(aSeller, seller);
        assertEq(cid, "QmTestCID");
        assertEq(startPrice, 1 ether);
        assertTrue(active);
    }

    function testPlaceBid() public {
        vm.prank(seller);
        platform.createAuction("QmTestCID", 1 ether, 0.1 ether, 60);

        vm.prank(bidder1);
        platform.placeBid{value: 1 ether}(1);

        (,,,,, uint256 highestBid, address highestBidder,,) = platform.auctions(1);
        assertEq(highestBid, 1 ether);
        assertEq(highestBidder, bidder1);
    }

    function test_RevertWhen_BidLowerThanMinimum() public {
        vm.prank(seller);
        platform.createAuction("QmTestCID", 1 ether, 0.1 ether, 60);

        vm.prank(bidder1);
        vm.expectRevert("Bid too low");
        platform.placeBid{value: 0.5 ether}(1);
    }

    function testEndAuctionAndPayout() public {
        vm.prank(seller);
        platform.createAuction("QmTestCID", 1 ether, 0.1 ether, 60);

        vm.prank(bidder1);
        platform.placeBid{value: 2 ether}(1);

        vm.warp(block.timestamp + 61 minutes);

        uint256 sellerBalanceBefore = seller.balance;

        platform.endAuction(1);

        uint256 expectedPayout = 2 ether - (2 ether * 2 / 100);
        assertEq(seller.balance, sellerBalanceBefore + expectedPayout);
    }
}
