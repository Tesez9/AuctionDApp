import { useEffect, useState } from "react";
import { useWallet } from "../context/WalletContext";
import { api } from "../services/api";
import { shortWallet } from "../services/blockchain";

export default function Users() {
  const { address, isOwner } = useWallet();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyWallet, setBusyWallet] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    api
      .listUsers()
      .then(setUsers)
      .catch(() => setError("Не удалось загрузить пользователей."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOwner) load();
    else setLoading(false);
  }, [isOwner]);

  const toggleBlock = async (user) => {
    setBusyWallet(user.wallet_address);
    setError(null);
    try {
      if (user.status === "blocked") {
        await api.unblockUser(user.wallet_address, address);
      } else {
        await api.blockUser(user.wallet_address, address);
      }
      load();
    } catch (e) {
      setError("Не удалось обновить статус пользователя.");
    } finally {
      setBusyWallet(null);
    }
  };

  if (!isOwner) {
    return (
      <section className="section">
        <div className="empty-state">
          <h3>Доступ ограничен</h3>
          <p>Эта страница доступна только владельцу платформы.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="section-heading">
        <div>
          <p>OWNER</p>
          <h2>Пользователи</h2>
        </div>
      </div>

      {error && <div className="banner banner-error">{error}</div>}
      {loading && <p className="muted">Загрузка...</p>}

      {!loading && (
        <div className="users-table">
          <div className="users-table-head">
            <span>Кошелёк</span>
            <span>Роль</span>
            <span>Статус</span>
            <span />
          </div>
          {users.map((u) => (
            <div className="users-table-row" key={u.wallet_address}>
              <span title={u.wallet_address}>{shortWallet(u.wallet_address)}</span>
              <span>{u.role}</span>
              <span className={`status-chip ${u.status === "blocked" ? "outbid" : "leading"}`}>
                {u.status === "blocked" ? "заблокирован" : "активен"}
              </span>
              <button
                className="cancel-button"
                disabled={busyWallet === u.wallet_address}
                onClick={() => toggleBlock(u)}
              >
                {u.status === "blocked" ? "Разблокировать" : "Заблокировать"}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
