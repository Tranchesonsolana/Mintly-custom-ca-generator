import { db } from "./db";
import { wallets, type Wallet, type InsertWallet } from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getWallets(): Promise<Wallet[]>;
  getWalletById(id: number): Promise<Wallet | undefined>;
  createWallet(wallet: InsertWallet): Promise<Wallet>;
  clearWallets(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getWallets(): Promise<Wallet[]> {
    return await db.select().from(wallets).orderBy(wallets.createdAt);
  }

  async getWalletById(id: number): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.id, id));
    return wallet;
  }

  async createWallet(insertWallet: InsertWallet): Promise<Wallet> {
    const [wallet] = await db
      .insert(wallets)
      .values(insertWallet)
      .returning();
    return wallet;
  }

  async clearWallets(): Promise<void> {
    await db.delete(wallets);
  }
}

export const storage = new DatabaseStorage();
