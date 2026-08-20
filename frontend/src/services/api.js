import axios from "axios";
import { BACKEND_URL } from "../config";

const client = axios.create({ baseURL: BACKEND_URL });

function ownerHeaders(wallet) {
  return wallet ? { headers: { "X-Wallet-Address": wallet } } : {};
}

export const api = {
  registerUser: (wallet_address) => client.post("/users", { wallet_address }).then((r) => r.data),
  getUser: (wallet) => client.get(`/users/${wallet}`).then((r) => r.data),
  listUsers: () => client.get("/users").then((r) => r.data),
  blockUser: (wallet, asOwner) =>
    client.patch(`/users/${wallet}/block`, {}, ownerHeaders(asOwner)).then((r) => r.data),
  unblockUser: (wallet, asOwner) =>
    client.patch(`/users/${wallet}/unblock`, {}, ownerHeaders(asOwner)).then((r) => r.data),

  createAuctionRecord: (payload) => client.post("/auctions", payload).then((r) => r.data),
  listAuctions: (seller) =>
    client.get("/auctions", { params: seller ? { seller } : {} }).then((r) => r.data),
  getAuctionRecord: (contractAuctionId) =>
    client.get(`/auctions/${contractAuctionId}`).then((r) => r.data),

  recordBid: (payload) => client.post("/bids", payload).then((r) => r.data),
  getAuctionBids: (contractAuctionId) =>
    client.get(`/auctions/${contractAuctionId}/bids`).then((r) => r.data),
  getUserBids: (wallet) => client.get(`/users/${wallet}/bids`).then((r) => r.data),

  uploadFile: (formData) =>
    client.post("/files/upload", formData).then((r) => r.data),

  getStatistics: () => client.get("/statistics").then((r) => r.data),
};
