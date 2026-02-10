import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Rocket, Upload, Loader2, ExternalLink, ArrowLeft, Wallet, CheckCircle } from "lucide-react";
import { useWalletContext } from "@/context/WalletContext";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { VersionedTransaction } from "@solana/web3.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface LaunchResult {
  success: boolean;
  signature: string;
  mintAddress: string;
  pumpUrl: string;
  solscanUrl: string;
}

export default function Launch() {
  const { wallets } = useWalletContext();
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [description, setDescription] = useState("");
  const [twitter, setTwitter] = useState("");
  const [telegram, setTelegram] = useState("");
  const [website, setWebsite] = useState("");
  const [selectedMintId, setSelectedMintId] = useState("");
  const [initialBuy, setInitialBuy] = useState("0");
  const [slippage, setSlippage] = useState("10");
  const [priorityFee, setPriorityFee] = useState("0.0005");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchResult, setLaunchResult] = useState<LaunchResult | null>(null);

  const selectedWallet = wallets.find((w) => w.id === selectedMintId);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleLaunch = async () => {
    if (!name || !symbol || !description || !selectedWallet || !imageFile) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields (name, symbol, description, mint wallet, and image).",
        variant: "destructive",
      });
      return;
    }

    if (!connected || !publicKey || !signTransaction) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your Solana wallet first.",
        variant: "destructive",
      });
      return;
    }

    setIsLaunching(true);
    setLaunchResult(null);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("symbol", symbol);
      formData.append("description", description);
      formData.append("twitter", twitter);
      formData.append("telegram", telegram);
      formData.append("website", website);
      formData.append("deployerPublicKey", publicKey.toBase58());
      formData.append("mintPrivateKey", selectedWallet.secretKey);
      formData.append("initialBuy", initialBuy);
      formData.append("slippage", slippage);
      formData.append("priorityFee", priorityFee);
      formData.append("image", imageFile);

      const res = await fetch("/api/launch", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Launch failed");
      }

      const txBytes = Uint8Array.from(atob(data.transaction), (c) => c.charCodeAt(0));
      const transaction = VersionedTransaction.deserialize(txBytes);

      const signedTx = await signTransaction(transaction);

      const rpcUrl = import.meta.env.VITE_RPC_URL || undefined;
      const sendConnection = rpcUrl
        ? new (await import("@solana/web3.js")).Connection(rpcUrl, "confirmed")
        : connection;

      const signature = await sendConnection.sendTransaction(signedTx, {
        skipPreflight: false,
        maxRetries: 3,
      });

      await sendConnection.confirmTransaction(signature, "confirmed");

      const mintAddress = data.mintAddress;
      setLaunchResult({
        success: true,
        signature,
        mintAddress,
        pumpUrl: `https://pump.fun/${mintAddress}`,
        solscanUrl: `https://solscan.io/tx/${signature}`,
      });

      toast({
        title: "Token Launched!",
        description: `${name} ($${symbol}) is now live on Pump.fun!`,
        className: "border-[#14F195] text-[#14F195]",
      });
    } catch (err: any) {
      const msg = err.message || "Launch failed";
      if (msg.includes("User rejected")) {
        toast({
          title: "Transaction Rejected",
          description: "You rejected the transaction in your wallet.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Launch Failed",
          description: msg,
          variant: "destructive",
        });
      }
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1639762681485-074b7f938ba0?q=80&w=2832&auto=format&fit=crop')] bg-cover bg-fixed bg-center">
      <div className="min-h-screen bg-background/90 backdrop-blur-sm px-4 py-8 md:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-8">

          <div className="flex items-center gap-4 pt-6">
            <Link href="/">
              <Button variant="ghost" className="text-muted-foreground" data-testid="button-back-home">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </Button>
            </Link>
          </div>

          <header className="text-center space-y-4">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-4"
            >
              <img src="/pumpfun-logo.png" alt="Pump.fun" className="w-14 h-14 rounded-2xl mx-auto" data-testid="img-pumpfun-logo-launch" />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-3xl md:text-5xl font-black tracking-tight"
            >
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#9945FF] to-[#14F195]">
                Launch Token
              </span>
              <span className="text-white ml-2">on Pump.fun</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-muted-foreground max-w-md mx-auto"
            >
              Deploy your token with a custom address directly to Pump.fun
            </motion.p>
          </header>

          {launchResult && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-panel rounded-2xl p-6 border-[#14F195]/30 space-y-4"
              data-testid="launch-result"
            >
              <h3 className="text-lg font-bold text-[#14F195]">Token Launched Successfully!</h3>
              <div className="space-y-2">
                <div className="bg-black/30 rounded-lg p-3 border border-white/5">
                  <span className="text-xs text-muted-foreground block mb-1">Mint Address</span>
                  <code className="text-sm font-mono text-white break-all" data-testid="text-mint-address">{launchResult.mintAddress}</code>
                </div>
                <div className="bg-black/30 rounded-lg p-3 border border-white/5">
                  <span className="text-xs text-muted-foreground block mb-1">Transaction</span>
                  <code className="text-sm font-mono text-white break-all" data-testid="text-tx-signature">{launchResult.signature}</code>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={launchResult.pumpUrl} target="_blank" rel="noopener noreferrer">
                  <Button className="bg-gradient-to-r from-[#14F195] to-[#10C477] text-black font-bold" data-testid="link-pump-fun">
                    <ExternalLink className="mr-2 h-4 w-4" /> View on Pump.fun
                  </Button>
                </a>
                <a href={launchResult.solscanUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="border-white/10" data-testid="link-solscan">
                    <ExternalLink className="mr-2 h-4 w-4" /> Solscan
                  </Button>
                </a>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="glass-panel rounded-2xl p-6 md:p-8 space-y-6"
          >
            <h2 className="text-lg font-bold text-white">Token Details</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Token Name *</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. My Token"
                  maxLength={32}
                  className="bg-black/20 border-white/10 focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-token-name"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Symbol *</label>
                <Input
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  placeholder="e.g. MTK"
                  maxLength={10}
                  className="bg-black/20 border-white/10 focus:border-[#9945FF] focus:ring-[#9945FF]/20 uppercase"
                  data-testid="input-token-symbol"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground ml-1">Description *</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your token..."
                maxLength={1000}
                rows={3}
                className="w-full rounded-md bg-black/20 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-muted-foreground focus:border-[#9945FF] focus:ring-1 focus:ring-[#9945FF]/20 focus:outline-none resize-none"
                data-testid="input-token-description"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground ml-1">Token Image *</label>
              <div
                className="border-2 border-dashed border-white/10 rounded-xl p-6 text-center cursor-pointer hover:border-[#9945FF]/30 transition-colors"
                onClick={() => fileInputRef.current?.click()}
                data-testid="input-token-image"
              >
                {imagePreview ? (
                  <div className="flex flex-col items-center gap-3">
                    <img src={imagePreview} alt="Preview" className="w-24 h-24 rounded-xl object-cover" />
                    <span className="text-sm text-muted-foreground">{imageFile?.name}</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-8 h-8 text-muted-foreground/50" />
                    <span className="text-sm text-muted-foreground">Click to upload image (max 5MB)</span>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Twitter</label>
                <Input
                  value={twitter}
                  onChange={(e) => setTwitter(e.target.value)}
                  placeholder="https://x.com/..."
                  className="bg-black/20 border-white/10 focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-twitter"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Telegram</label>
                <Input
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  placeholder="https://t.me/..."
                  className="bg-black/20 border-white/10 focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-telegram"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Website</label>
                <Input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className="bg-black/20 border-white/10 focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-website"
                />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="glass-panel rounded-2xl p-6 md:p-8 space-y-6"
          >
            <h2 className="text-lg font-bold text-white">Wallet & Launch Settings</h2>

            <div className="space-y-3">
              <label className="text-sm font-medium text-muted-foreground ml-1">Deployer Wallet *</label>
              <div className="flex items-center gap-4">
                <WalletMultiButton
                  style={{
                    background: connected
                      ? "linear-gradient(to right, #14F195, #10C477)"
                      : "linear-gradient(to right, #9945FF, #14F195)",
                    borderRadius: "0.75rem",
                    height: "3rem",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                  }}
                  data-testid="button-connect-wallet"
                />
              </div>
              {connected && publicKey && (
                <div className="flex items-center gap-2 text-sm text-[#14F195]">
                  <CheckCircle className="w-4 h-4" />
                  <span>Connected: {publicKey.toBase58().slice(0, 6)}...{publicKey.toBase58().slice(-4)}</span>
                </div>
              )}
              {!connected && (
                <div className="flex items-start gap-2 text-xs text-muted-foreground mt-1">
                  <Wallet className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Connect your Phantom or Solflare wallet. This wallet will pay for the transaction and become the token creator.</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground ml-1">Select Mint Wallet (Custom CA) *</label>
              {wallets.length > 0 ? (
                <select
                  value={selectedMintId}
                  onChange={(e) => setSelectedMintId(e.target.value)}
                  className="w-full rounded-md bg-black/20 border border-white/10 px-3 py-2.5 text-sm text-white font-mono focus:border-[#9945FF] focus:ring-1 focus:ring-[#9945FF]/20 focus:outline-none"
                  data-testid="select-mint-wallet"
                >
                  <option value="" className="bg-[hsl(260,30%,12%)]">-- Select a custom CA --</option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id} className="bg-[hsl(260,30%,12%)]">
                      {w.publicKey.slice(0, 8)}...{w.publicKey.slice(-6)}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-sm text-muted-foreground p-3 border border-white/5 rounded-lg">
                  No custom addresses generated yet.{" "}
                  <Link href="/" className="text-[#14F195] underline">Generate one first</Link>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Initial Buy (SOL)</label>
                <Input
                  type="number"
                  value={initialBuy}
                  onChange={(e) => setInitialBuy(e.target.value)}
                  placeholder="0"
                  step="0.01"
                  min="0"
                  className="bg-black/20 border-white/10 font-mono focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-initial-buy"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Slippage (%)</label>
                <Input
                  type="number"
                  value={slippage}
                  onChange={(e) => setSlippage(e.target.value)}
                  placeholder="10"
                  min="1"
                  max="50"
                  className="bg-black/20 border-white/10 font-mono focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-slippage"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">Priority Fee (SOL)</label>
                <Input
                  type="number"
                  value={priorityFee}
                  onChange={(e) => setPriorityFee(e.target.value)}
                  placeholder="0.0005"
                  step="0.0001"
                  min="0"
                  className="bg-black/20 border-white/10 font-mono focus:border-[#9945FF] focus:ring-[#9945FF]/20"
                  data-testid="input-priority-fee"
                />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="pb-20"
          >
            <Button
              size="lg"
              className="w-full h-14 bg-gradient-to-r from-[#9945FF] to-[#14F195] text-white font-bold text-lg shadow-lg shadow-[#9945FF]/25"
              onClick={handleLaunch}
              disabled={isLaunching || !name || !symbol || !description || !connected || !selectedMintId || !imageFile}
              data-testid="button-launch-token"
            >
              {isLaunching ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Launching Token...
                </>
              ) : (
                <>
                  <Rocket className="mr-2 h-5 w-5" /> Launch on Pump.fun
                </>
              )}
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
