import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";

interface VanityRequest {
  prefix: string;
  caseSensitive: boolean;
}

self.onmessage = (e: MessageEvent<VanityRequest>) => {
  const { prefix, caseSensitive } = e.data;
  let attempts = 0;
  const maxAttempts = 50_000_000;
  const batchSize = 500;
  let lastProgressTime = Date.now();

  const runBatch = () => {
    for (let i = 0; i < batchSize && attempts < maxAttempts; i++) {
      attempts++;
      const kp = Keypair.generate();
      const pubKey = kp.publicKey.toBase58();

      const match = caseSensitive
        ? pubKey.startsWith(prefix)
        : pubKey.toLowerCase().startsWith(prefix.toLowerCase());

      if (match) {
        self.postMessage({
          type: "found",
          publicKey: pubKey,
          secretKey: bs58.encode(kp.secretKey),
          attempts,
        });
        return;
      }
    }

    if (attempts >= maxAttempts) {
      self.postMessage({ type: "timeout", attempts });
      return;
    }

    const now = Date.now();
    if (now - lastProgressTime >= 300) {
      self.postMessage({ type: "progress", attempts });
      lastProgressTime = now;
    }

    setTimeout(runBatch, 0);
  };

  self.postMessage({ type: "progress", attempts: 0 });
  runBatch();
};
