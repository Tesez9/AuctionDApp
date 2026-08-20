import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuctionCard from "../components/AuctionCard";
import { useWallet } from "../context/WalletContext";
import { getMergedAuctions } from "../services/auctionData";

export default function OrganizerDashboard() {
  const { address, connect } = useWallet();
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!address) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    setLoading(true);
    getMergedAuctions()
      .then(
        (list) =>
          mounted && setAuctions(list.filter((a) => a.seller.toLowerCase() === address.toLowerCase()))
      )
      .catch((e) => console.error(e))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [address]);

  if (!address) {
    return (
      <section className="section">
        <div className="empty-state">
          <h3>Подключите кошелёк</h3>
          <p>Чтобы увидеть свои аукционы, подключите MetaMask.</p>
          <button className="submit-button" onClick={connect}>
            Подключить кошелёк
          </button>
        </div>
      </section>
    );
  }

  const active = auctions.filter((a) => a.active);
  const finished = auctions.filter((a) => !a.active);
  const totalVolume = auctions.reduce((sum, a) => sum + (Number(a.highestBidEth) || 0), 0);

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <p>ORGANIZER</p>
          <h2>Мои аукционы</h2>
        </div>
        <Link to="/organizer/create" className="submit-button">
          + Создать лот
        </Link>
      </div>

      <div className="stats-row">
        <div>
          <span>Активные</span>
          <b>{active.length}</b>
        </div>
        <div>
          <span>Завершённые</span>
          <b>{finished.length}</b>
        </div>
        <div>
          <span>Общий объём</span>
          <b>{totalVolume.toFixed(4)} ETH</b>
        </div>
      </div>

      {loading && <p className="muted">Загрузка...</p>}
      {!loading && !auctions.length && (
        <div className="empty-state">
          <h3>У вас пока нет аукционов</h3>
          <Link to="/organizer/create" className="submit-button">
            Создать первый лот
          </Link>
        </div>
      )}

      <div className="auction-grid">
        {auctions.map((a) => (
          <AuctionCard key={a.contractAuctionId} auction={a} />
        ))}
      </div>
    </section>
  );
}
