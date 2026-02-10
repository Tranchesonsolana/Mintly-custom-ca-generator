import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export interface ClientWallet {
  id: string;
  publicKey: string;
  secretKey: string;
  createdAt: number;
}

interface WalletContextType {
  wallets: ClientWallet[];
  addWallet: (publicKey: string, secretKey: string) => void;
  clearWallets: () => void;
}

const WalletContext = createContext<WalletContextType | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<ClientWallet[]>([]);

  const addWallet = useCallback((publicKey: string, secretKey: string) => {
    const wallet: ClientWallet = {
      id: crypto.randomUUID(),
      publicKey,
      secretKey,
      createdAt: Date.now(),
    };
    setWallets((prev) => [...prev, wallet]);
  }, []);

  const clearWallets = useCallback(() => {
    setWallets([]);
  }, []);

  return (
    <WalletContext.Provider value={{ wallets, addWallet, clearWallets }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWalletContext() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWalletContext must be used within WalletProvider");
  return ctx;
}
