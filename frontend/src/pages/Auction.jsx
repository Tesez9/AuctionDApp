import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Countdown from "../components/Countdown";
import BidForm from "../components/BidForm";
import { useWallet } from "../context/WalletContext";
import { getMergedAuction } from "../services/auctionData";
import { cidToUrl } from "../services/pinata";
import { api } from "../services/api";
import * as chain from "../services/blockchain";

export default function Auction() {
  const { id } = useParams();
  const auctionId = Number(id);
  const { address, isBlocked, connect } = useWallet();

  const [auction, setAuction] = useState(null);
  const [bids, setBids] = useState([]);
  const [pending, setPending] = useState("0");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, b] = await Promise.all([
        getMergedAuction(auctionId),
        api.getAuctionBids(auctionId).catch(() => []),
      ]);
      setAuction(a);
      setBids(b);
      if (address) {
        const p = await chain.getPendingReturn(address);
        setPending(p.eth);
      }
    } catch (e) {
      setError(chain.describeTxError(e));
    } finally {
      setLoading(false);
    }
  }, [auctionId, address]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBid = async (amountEth) => {
    setBusy(true);
    setError(null);
    try {
      const { tx } = await chain.placeBidOnChain(auctionId, amountEth);
      await api
        .recordBid({
          contract_auction_id: auctionId,
          bidder: address,
          amount_eth: Number(amountEth),
          transaction_hash: tx.hash,
        })
        .catch(() => {});
      setNotice("Ставка принята!");
      await load();
    } catch (e) {
      setError(chain.describeTxError(e));
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async () => {
    setBusy(true);
    setError(null);
    try {
      await chain.withdrawBidOnChain();
      setNotice("Средства выведены на ваш кошелёк.");
      await load();
    } catch (e) {
      setError(chain.describeTxError(e));
    } finally {
      setBusy(false);
    }
  };

  const handleEnd = async () => {
    setBusy(true);
    setError(null);
    try {
      await chain.endAuctionOnChain(auctionId);
      setNotice("Аукцион завершён.");
      await load();
    } catch (e) {
      setError(chain.describeTxError(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !auction) {
    return (
      <section className="section">
        <p className="muted">Загрузка...</p>
      </section>
    );
  }

  if (!auction) {
    return (
      <section className="section">
        <p className="muted">Аукцион не найден.</p>
      </section>
    );
  }

  const isSeller = address && auction.seller.toLowerCase() === address.toLowerCase();
  const isWinner =
    address && auction.highestBidder?.toLowerCase() === address.toLowerCase() && !auction.active;
  const deadlinePassed = auction.endTime * 1000 <= Date.now();
  const needsFinalization = auction.active && deadlinePassed;
  const minBid = chain.minNextBidEth(auction);

  return (
    <section className="section auction-detail">
      <Link to="/auctions" className="back-link">
        ← Все аукционы
      </Link>

      {notice && <div className="banner banner-success">{notice}</div>}
      {error && <div className="banner banner-error">{error}</div>}
      {isBlocked && (
        <div className="banner banner-error">
          Ваш аккаунт заблокирован платформой. Ставки недоступны.
        </div>
      )}

      <div className="auction-detail-grid">
        <div className="detail-image">
          <img src={cidToUrl(auction.imageCid)} alt={auction.title} />
        </div>

        <div className="detail-info">
          <p className="lot-label">ЛОТ #{auction.contractAuctionId}</p>
          <h1>{auction.title}</h1>
          <p className="detail-description">{auction.description || "Описание отсутствует."}</p>

          <div className="price-row">
            <div>
              <span>Стартовая цена</span>
              <b>{auction.startPriceEth} ETH</b>
            </div>
            <div>
              <span>Текущая ставка</span>
              <b>{Number(auction.highestBidEth) > 0 ? auction.highestBidEth : "—"} ETH</b>
            </div>
          </div>

          <div className="countdown-row">
            <span>{auction.active ? "Осталось:" : "Статус:"}</span>
            {auction.active ? (
              <Countdown endTime={auction.endTime} onEnd={load} />
            ) : (
              <b className="status-ended">Завершён</b>
            )}
          </div>

          {isWinner && (
            <div className="banner banner-success">🏆 Вы выиграли этот аукцион!</div>
          )}

          {!address && (
            <button className="submit-button" onClick={connect}>
              Подключить кошелёк, чтобы делать ставки
            </button>
          )}

          {address && isSeller && (
            <p className="muted">Вы не можете делать ставки на собственный лот.</p>
          )}

          {address && !isSeller && auction.active && !deadlinePassed && !isBlocked && (
            <BidForm minBidEth={minBid} onSubmit={handleBid} disabled={busy} loading={busy} />
          )}

          {needsFinalization && (
            <button className="submit-button" onClick={handleEnd} disabled={busy}>
              {busy ? "Завершение..." : "Завершить аукцион"}
            </button>
          )}

          {address && Number(pending) > 0 && (
            <div className="refund-panel">
              <div>
                <span>Доступно к выводу (по всем вашим ставкам)</span>
                <b>{pending} ETH</b>
              </div>
              <button className="cancel-button" onClick={handleWithdraw} disabled={busy}>
                Вывести
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bid-history">
        <h3>История ставок</h3>
        {!bids.length && <p className="muted">Ставок пока нет.</p>}
        <ul>
          {bids.map((b) => (
            <li key={b.id}>
              <span className="bid-amount">{b.amount_eth} ETH</span>
              <span className="bidder">{chain.shortWallet(b.bidder)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
