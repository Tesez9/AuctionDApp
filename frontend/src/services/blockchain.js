import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CHAIN_ID, CHAIN_ID_HEX, RPC_URL, NETWORK_NAME } from "../config";
import AuctionArtifact from "../contracts/AuctionPlatform.json";

const ABI = AuctionArtifact.abi;

export function hasMetaMask() {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export function getProvider() {
  if (!hasMetaMask()) throw new Error("MetaMask не найден. Установите расширение MetaMask.");
  return new ethers.BrowserProvider(window.ethereum);
}

export async function getSigner() {
  const provider = getProvider();
  return provider.getSigner();
}

export async function getReadContract() {
  const provider = getProvider();
  return new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
}

export async function getWriteContract() {
  const signer = await getSigner();
  return new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
}

export async function connectWallet() {
  const provider = getProvider();
  const accounts = await provider.send("eth_requestAccounts", []);
  if (!accounts?.length) throw new Error("Кошелёк не подключён.");
  return accounts[0];
}

export async function getConnectedAddress() {
  if (!hasMetaMask()) return null;
  const provider = getProvider();
  const accounts = await provider.send("eth_accounts", []);
  return accounts?.[0] ?? null;
}

export async function getChainId() {
  const provider = getProvider();
  const network = await provider.getNetwork();
  return Number(network.chainId);
}

export function isCorrectNetwork(chainId) {
  return Number(chainId) === CHAIN_ID;
}

export async function switchToAnvilNetwork() {
  if (!hasMetaMask()) throw new Error("MetaMask не найден.");
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: CHAIN_ID_HEX }],
    });
  } catch (switchError) {
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: CHAIN_ID_HEX,
            chainName: NETWORK_NAME,
            rpcUrls: [RPC_URL],
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
          },
        ],
      });
    } else {
      throw switchError;
    }
  }
}


function mapAuctionTuple(id, raw) {
  return {
    id: Number(id),
    seller: raw[1],
    metadataCID: raw[2],
    startPrice: raw[3],
    minimumIncrement: raw[4],
    highestBid: raw[5],
    highestBidder: raw[6],
    endTime: Number(raw[7]),
    active: raw[8],
    // Derived, UI-friendly fields:
    startPriceEth: ethers.formatEther(raw[3]),
    minimumIncrementEth: ethers.formatEther(raw[4]),
    highestBidEth: ethers.formatEther(raw[5]),
    hasEnded: Number(raw[7]) * 1000 <= Date.now() || raw[8] === false,
  };
}

export async function getAuctionCount() {
  const contract = await getReadContract();
  const count = await contract.auctionCount();
  return Number(count);
}

export async function getAuction(id) {
  const contract = await getReadContract();
  const raw = await contract.auctions(id);
  return mapAuctionTuple(id, raw);
}

export async function getAllAuctions() {
  const contract = await getReadContract();
  const count = Number(await contract.auctionCount());
  const ids = Array.from({ length: count }, (_, i) => i + 1);
  const raws = await Promise.all(ids.map((id) => contract.auctions(id)));
  return raws.map((raw, i) => mapAuctionTuple(ids[i], raw));
}

export async function getPendingReturn(address) {
  const contract = await getReadContract();
  const value = await contract.pendingReturns(address);
  return { wei: value, eth: ethers.formatEther(value) };
}

export async function getPlatformOwner() {
  const contract = await getReadContract();
  return contract.platformOwner();
}

export async function getPlatformFeePercentage() {
  const contract = await getReadContract();
  const fee = await contract.platformFeePercentage();
  return Number(fee);
}

export async function createAuctionOnChain({ metadataCID, startPriceEth, minimumIncrementEth, durationMinutes }) {
  const contract = await getWriteContract();
  const tx = await contract.createAuction(
    metadataCID,
    ethers.parseEther(String(startPriceEth)),
    ethers.parseEther(String(minimumIncrementEth)),
    BigInt(Math.round(durationMinutes))
  );
  const receipt = await tx.wait();
  return { tx, receipt, auctionId: extractAuctionIdFromReceipt(contract, receipt) };
}

function extractAuctionIdFromReceipt(contract, receipt) {
  for (const log of receipt.logs ?? []) {
    try {
      const parsed = contract.interface.parseLog(log);
      if (parsed?.name === "AuctionCreated") {
        return Number(parsed.args.id);
      }
    } catch {
    }
  }
  return null;
}

export async function placeBidOnChain(auctionId, bidAmountEth) {
  const contract = await getWriteContract();
  const tx = await contract.placeBid(auctionId, { value: ethers.parseEther(String(bidAmountEth)) });
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function withdrawBidOnChain() {
  const contract = await getWriteContract();
  const tx = await contract.withdrawBid();
  const receipt = await tx.wait();
  return { tx, receipt };
}

export async function endAuctionOnChain(auctionId) {
  const contract = await getWriteContract();
  const tx = await contract.endAuction(auctionId);
  const receipt = await tx.wait();
  return { tx, receipt };
}

export function shortWallet(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function minNextBidEth(auction) {
  if (!auction) return "0";
  const highest = BigInt(auction.highestBid ?? 0n);
  if (highest === 0n) return auction.startPriceEth;
  const next = highest + BigInt(auction.minimumIncrement ?? 0n);
  return ethers.formatEther(next);
}

export function describeTxError(err) {
  const apiDetail = err?.response?.data?.detail;
  if (typeof apiDetail === "string" && apiDetail) return apiDetail;
  const raw = err?.reason || err?.shortMessage || err?.message || "";
  if (raw.includes("user rejected") || err?.code === "ACTION_REJECTED") {
    return "Транзакция отклонена в MetaMask.";
  }
  if (raw.includes("bid below minimum")) return "Ставка ниже минимально допустимой.";
  if (raw.includes("auction has ended") || raw.includes("not yet ended")) {
    return "Аукцион уже завершён или ещё не завершился.";
  }
  if (raw.includes("insufficient funds")) return "Недостаточно ETH на балансе кошелька.";
  return raw || "Не удалось выполнить транзакцию.";
}
