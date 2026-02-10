import type { Express } from "express";
import type { Server } from "http";
import { z } from "zod";
import { Keypair, Connection, VersionedTransaction } from "@solana/web3.js";
import bs58 from "bs58";
import FormData from "form-data";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/launch", upload.single("image"), async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(1).max(32),
        symbol: z.string().min(1).max(10),
        description: z.string().min(1).max(1000),
        twitter: z.string().optional().default(""),
        telegram: z.string().optional().default(""),
        website: z.string().optional().default(""),
        deployerPublicKey: z.string().min(1),
        mintPrivateKey: z.string().min(1),
        initialBuy: z.string().optional().default("0"),
        slippage: z.string().optional().default("10"),
        priorityFee: z.string().optional().default("0.0005"),
      });

      const input = schema.parse(req.body);
      const imageFile = req.file;

      if (!imageFile) {
        return res.status(400).json({ message: "Token image is required" });
      }

      const allowedMimes = ["image/png", "image/jpeg", "image/gif", "image/webp"];
      if (!allowedMimes.includes(imageFile.mimetype)) {
        return res.status(400).json({ message: "Image must be PNG, JPEG, GIF, or WebP" });
      }

      const parsedBuy = parseFloat(input.initialBuy);
      if (isNaN(parsedBuy) || parsedBuy < 0) {
        return res.status(400).json({ message: "Initial buy must be 0 or greater" });
      }

      const parsedSlippage = parseInt(input.slippage);
      if (isNaN(parsedSlippage) || parsedSlippage < 1 || parsedSlippage > 50) {
        return res.status(400).json({ message: "Slippage must be between 1 and 50" });
      }

      const parsedPriorityFee = parseFloat(input.priorityFee);
      if (isNaN(parsedPriorityFee) || parsedPriorityFee < 0) {
        return res.status(400).json({ message: "Priority fee must be 0 or greater" });
      }

      let mintKeypair: Keypair;
      try {
        const mintSecretBytes = bs58.decode(input.mintPrivateKey);
        mintKeypair = Keypair.fromSecretKey(mintSecretBytes);
      } catch {
        return res.status(400).json({ message: "Invalid mint wallet key" });
      }

      const formData = new FormData();
      formData.append("name", input.name);
      formData.append("symbol", input.symbol);
      formData.append("description", input.description);
      formData.append("twitter", input.twitter);
      formData.append("telegram", input.telegram);
      formData.append("website", input.website);
      formData.append("showName", "true");
      formData.append("file", imageFile.buffer, {
        filename: imageFile.originalname,
        contentType: imageFile.mimetype,
      });

      const metadataResponse = await fetch("https://pump.fun/api/ipfs", {
        method: "POST",
        body: formData as any,
        headers: formData.getHeaders(),
      });

      if (!metadataResponse.ok) {
        const errText = await metadataResponse.text();
        return res.status(502).json({ message: `Failed to upload metadata to IPFS: ${errText}` });
      }

      const metadataJson = await metadataResponse.json() as { metadataUri: string };

      const createResponse = await fetch("https://pumpportal.fun/api/trade-local", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publicKey: input.deployerPublicKey,
          action: "create",
          tokenMetadata: {
            name: input.name,
            symbol: input.symbol,
            uri: metadataJson.metadataUri,
          },
          mint: mintKeypair.publicKey.toBase58(),
          denominatedInSol: "true",
          amount: parsedBuy,
          slippage: parsedSlippage,
          priorityFee: parsedPriorityFee,
          pool: "pump",
        }),
      });

      if (!createResponse.ok) {
        const errText = await createResponse.text();
        return res.status(502).json({ message: `PumpPortal API error: ${errText}` });
      }

      const txData = await createResponse.arrayBuffer();
      const tx = VersionedTransaction.deserialize(new Uint8Array(txData));

      tx.sign([mintKeypair]);

      const serializedTx = Buffer.from(tx.serialize()).toString("base64");

      res.json({
        success: true,
        transaction: serializedTx,
        mintAddress: mintKeypair.publicKey.toBase58(),
      });
    } catch (err: any) {
      console.error("Launch error:", err);
      res.status(500).json({ message: err.message || "Failed to launch token" });
    }
  });

  return httpServer;
}
