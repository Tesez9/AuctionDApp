import { createContext, useContext, useState, useEffect, useCallback } from "react";
import * as chain from "../services/blockchain";
import { api } from "../services/api";

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [address, setAddress] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [platformOwner, setPlatformOwner] = useState(null);
  const [dbUser, setDbUser] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);

  const syncUser = useCallback(async (addr) => {
    try {
      const user = await api.registerUser(addr);
      setDbUser(user);
    } catch (e) {
      console.error("Failed to sync user with backend", e);
    }
  }, []);

  const refreshChain = useCallback(async () => {
    try {
      const id = await chain.getChainId();
      setChainId(id);
    } catch {
    }
  }, []);

  const loadPlatformOwner = useCallback(async () => {
    try {
      const owner = await chain.getPlatformOwner();
      setPlatformOwner(owner);
    } catch {
    }
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setConnecting(true);
    try {
      const addr = await chain.connectWallet();
      setAddress(addr);
      await refreshChain();
      await loadPlatformOwner();
      await syncUser(addr);
    } catch (e) {
      setError(chain.describeTxError(e));
    } finally {
      setConnecting(false);
    }
  }, [refreshChain, loadPlatformOwner, syncUser]);

  const switchNetwork = useCallback(async () => {
    try {
      await chain.switchToAnvilNetwork();
      await refreshChain();
      await loadPlatformOwner();
    } catch (e) {
      setError(chain.describeTxError(e));
    }
  }, [refreshChain, loadPlatformOwner]);

  useEffect(() => {
    if (!chain.hasMetaMask()) return undefined;

    chain.getConnectedAddress().then((addr) => {
      if (addr) {
        setAddress(addr);
        refreshChain();
        loadPlatformOwner();
        syncUser(addr);
      }
    });

    const handleAccountsChanged = (accounts) => {
      if (!accounts.length) {
        setAddress(null);
        setDbUser(null);
      } else {
        setAddress(accounts[0]);
        syncUser(accounts[0]);
      }
    };
    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener?.("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [refreshChain, loadPlatformOwner, syncUser]);

  const isOwner = Boolean(
    address && platformOwner && address.toLowerCase() === platformOwner.toLowerCase()
  );
  const isBlocked = dbUser?.status === "blocked";
  const isCorrectNetwork = chainId != null && chain.isCorrectNetwork(chainId);

  const value = {
    address,
    chainId,
    isCorrectNetwork,
    platformOwner,
    isOwner,
    dbUser,
    isBlocked,
    connecting,
    error,
    connect,
    switchNetwork,
    refreshUser: () => address && syncUser(address),
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within a WalletProvider");
  return ctx;
}
