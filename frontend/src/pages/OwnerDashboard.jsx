import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWallet } from "../context/WalletContext";
import { api } from "../services/api";
import * as chain from "../services/blockchain";

export default function OwnerDashboard() {
  const { address, isOwner, connect, platformOwner } = useWallet();
  const [stats, setStats] = useState(null);
  const [feeBps, setFeeBps] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOwner) {
      setLoading(false);
      return undefined;
    }
    let mounted = true;
    Promise.all([api.getStatistics(), chain.getPlatformFeePercentage()])
      .then(([s, fee]) => {
        if (mounted) {
          setStats(s);
          setFeeBps(fee);
        }
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [isOwner]);

  if (!address) {
    return (
      <section className="section">
        <div className="empty-state">
          <h3>Подключите кошелёк</h3>
          <button className="submit-button" onClick={connect}>
            Подключить кошелёк
          </button>
        </div>
      </section>
    );
  }

  if (!isOwner) {
    return (
      <section className="section">
        <div className="empty-state">
          <h3>Доступ ограничен</h3>
          <p>
            Эта страница доступна только владельцу платформы
            {platformOwner ? ` (${chain.shortWallet(platformOwner)})` : ""}.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <p>OWNER</p>
          <h2>Панель платформы</h2>
        </div>
        <Link to="/owner/users" className="submit-button">
          Пользователи
        </Link>
      </div>

      {loading && <p className="muted">Загрузка...</p>}
      {stats && (
        <div className="stats-grid">
          <div>
            <span>Пользователей</span>
            <b>{stats.total_users}</b>
          </div>
          <div>
            <span>Заблокировано</span>
            <b>{stats.blocked_users}</b>
          </div>
          <div>
            <span>Аукционов</span>
            <b>{stats.total_auctions}</b>
          </div>
          <div>
            <span>Ставок всего</span>
            <b>{stats.total_bids}</b>
          </div>
          <div>
            <span>Объём торгов</span>
            <b>{stats.total_volume_eth} ETH</b>
          </div>
          <div>
            <span>Комиссия платформы</span>
            <b>{feeBps != null ? `${(feeBps / 100).toFixed(2)}%` : "—"}</b>
          </div>
        </div>
      )}
    </section>
  );
}
