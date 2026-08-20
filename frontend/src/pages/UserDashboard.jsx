import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { api } from "../services/api";
import * as chain from "../services/blockchain";

const TABS = [
  { key: "overview", path: "/user", label: "Обзор" },
  { key: "bids", path: "/user/bids", label: "Мои ставки" },
  { key: "won", path: "/user/won", label: "Выигранные" },
];

export default function UserDashboard() {
  const { address, connect, dbUser } = useWallet();
  const location = useLocation();

  const [bids, setBids] = useState([]);
  const [pending, setPending] = useState("0");
  const [auctionsById, setAuctionsById] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const activeTab = TABS.find((t) => t.path === location.pathname)?.key || "overview";

  useEffect(() => {
    if (!address) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    setLoading(true);
    Promise.all([
      api.getUserBids(address).catch(() => []),
      chain.getPendingReturn(address),
      chain.getAllAuctions(),
    ])
      .then(([userBids, pendingReturn, allAuctions]) => {
        if (!mounted) return;
        setBids(userBids);
        setPending(pendingReturn.eth);
        const map = {};
        allAuctions.forEach((a) => {
          map[a.id] = a;
        });
        setAuctionsById(map);
      })
      .catch((e) => mounted && setError(chain.describeTxError(e)))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [address]);

  const uniqueAuctionIds = useMemo(
    () => [...new Set(bids.map((b) => b.contract_auction_id))],
    [bids]
  );

  const wonAuctions = uniqueAuctionIds
    .map((id) => auctionsById[id])
    .filter((a) => a && !a.active && a.highestBidder?.toLowerCase() === address?.toLowerCase());

  const activeBidsCount = uniqueAuctionIds.filter((id) => auctionsById[id]?.active).length;
  const lostCount = uniqueAuctionIds.length - wonAuctions.length - activeBidsCount;

  const handleWithdraw = async () => {
    setBusy(true);
    setError(null);
    try {
      await chain.withdrawBidOnChain();
      setNotice("Средства выведены.");
      const p = await chain.getPendingReturn(address);
      setPending(p.eth);
    } catch (e) {
      setError(chain.describeTxError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!address) {
    return (
      <section className="section">
        <div className="empty-state">
          <h3>Подключите кошелёк</h3>
          <p>Чтобы увидеть личный кабинет участника, подключите MetaMask.</p>
          <button className="submit-button" onClick={connect}>
            Подключить кошелёк
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <p>PARTICIPANT</p>
          <h2>Мой аккаунт</h2>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <Link key={t.key} to={t.path} className={activeTab === t.key ? "active" : ""}>
            {t.label}
          </Link>
        ))}
      </div>

      {notice && <div className="banner banner-success">{notice}</div>}
      {error && <div className="banner banner-error">{error}</div>}
      {dbUser?.status === "blocked" && (
        <div className="banner banner-error">Ваш аккаунт заблокирован платформой.</div>
      )}

      {activeTab === "overview" && (
        <>
          <div className="account-card">
            <div>
              <span>Кошелёк</span>
              <b>{chain.shortWallet(address)}</b>
            </div>
            <div>
              <span>Активные ставки</span>
              <b>{activeBidsCount}</b>
            </div>
            <div>
              <span>Выиграно</span>
              <b>{wonAuctions.length}</b>
            </div>
            <div>
              <span>Проиграно</span>
              <b>{Math.max(lostCount, 0)}</b>
            </div>
          </div>

          <div className="refund-panel">
            <div>
              <span>Доступно к выводу</span>
              <b>{pending} ETH</b>
            </div>
            <button
              className="cancel-button"
              onClick={handleWithdraw}
              disabled={busy || Number(pending) <= 0}
            >
              {busy ? "..." : "Вывести"}
            </button>
          </div>
        </>
      )}

      {activeTab === "bids" && (
        <div className="bids-table">
          {loading && <p className="muted">Загрузка...</p>}
          {!loading && !uniqueAuctionIds.length && <p className="muted">Вы ещё не делали ставок.</p>}
          {uniqueAuctionIds.map((id) => {
            const chainAuction = auctionsById[id];
            const myLatest = bids.find((b) => b.contract_auction_id === id);
            const isHighest =
              chainAuction && chainAuction.highestBidder?.toLowerCase() === address.toLowerCase();
            return (
              <Link to={`/auction/${id}`} key={id} className="bid-row">
                <div>
                  <span>Лот</span>
                  <b>#{id}</b>
                </div>
                <div>
                  <span>Ваша ставка</span>
                  <b>{myLatest?.amount_eth} ETH</b>
                </div>
                <div>
                  <span>Текущая</span>
                  <b>{chainAuction?.highestBidEth} ETH</b>
                </div>
                <span className={`status-chip ${isHighest ? "leading" : "outbid"}`}>
                  {!chainAuction?.active ? (isHighest ? "WON" : "LOST") : isHighest ? "HIGHEST BIDDER" : "OUTBID"}
                </span>
              </Link>
            );
          })}
        </div>
      )}

      {activeTab === "won" && (
        <div className="auction-grid">
          {loading && <p className="muted">Загрузка...</p>}
          {!loading && !wonAuctions.length && <p className="muted">Выигранных аукционов пока нет.</p>}
          {wonAuctions.map((a) => (
            <Link to={`/auction/${a.id}`} key={a.id} className="won-card">
              <span className="status-chip leading">WON</span>
              <b>Лот #{a.id}</b>
              <span>{a.highestBidEth} ETH</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
