import { useWallet } from "../context/WalletContext";
import { shortWallet } from "../services/blockchain";

export default function WalletButton() {
  const { address, connecting, connect, isCorrectNetwork, switchNetwork } = useWallet();

  if (!address) {
    return (
      <button className="wallet-button" onClick={connect} disabled={connecting}>
        {connecting ? "Подключение..." : "Подключить кошелёк"}
      </button>
    );
  }

  if (!isCorrectNetwork) {
    return (
      <button className="wallet-button wallet-button--warning" onClick={switchNetwork}>
        Не та сеть
      </button>
    );
  }

  return (
    <span className="wallet-button wallet-button--connected" title={address}>
      <span className="wallet-dot" />
      {shortWallet(address)}
    </span>
  );
}
