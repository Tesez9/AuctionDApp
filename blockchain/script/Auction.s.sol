// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/AuctionPlatform.sol";

contract DeployScript is Script {
    function run() external {
        vm.startBroadcast(0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80);
        AuctionPlatform platform = new AuctionPlatform();
        vm.stopBroadcast();
        console.log("Deployed AuctionPlatform to:", address(platform));
    }
}
