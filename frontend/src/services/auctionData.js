import { getAllAuctions, getAuction } from "./blockchain";
import { api } from "./api";

function mergeOne(chainAuction, meta) {
  return {
    contractAuctionId: chainAuction.id,
    seller: chainAuction.seller,
    metadataCID: chainAuction.metadataCID,
    startPrice: chainAuction.startPrice,
    startPriceEth: chainAuction.startPriceEth,
    minimumIncrement: chainAuction.minimumIncrement,
    minimumIncrementEth: chainAuction.minimumIncrementEth,
    highestBid: chainAuction.highestBid,
    highestBidEth: chainAuction.highestBidEth,
    highestBidder: chainAuction.highestBidder,
    endTime: chainAuction.endTime,
    active: chainAuction.active,
    title: meta?.title || `Лот #${chainAuction.id}`,
    description: meta?.description || "",
    imageCid: meta?.image_cid || chainAuction.metadataCID || "",
  };
}

export async function getMergedAuctions() {
  const [chainAuctions, records] = await Promise.all([
    getAllAuctions(),
    api.listAuctions().catch(() => []),
  ]);
  const byId = new Map(records.map((r) => [r.contract_auction_id, r]));
  return chainAuctions
    .map((a) => mergeOne(a, byId.get(a.id)))
    .sort((a, b) => b.contractAuctionId - a.contractAuctionId);
}

export async function getMergedAuction(id) {
  const [chainAuction, record] = await Promise.all([
    getAuction(id),
    api.getAuctionRecord(id).catch(() => null),
  ]);
  return mergeOne(chainAuction, record);
}
