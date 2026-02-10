import { useState, useRef, useCallback, useEffect } from "react";
import { saveAs } from "file-saver";
import { motion } from "framer-motion";
import { Download, Trash2, Loader2, Search, Target, X, Rocket, ShieldCheck, AlertTriangle } from "lucide-react";
import { useWalletContext } from "@/context/WalletContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WalletCard } from "@/components/WalletCard";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function Home() {
  const { wallets, addWallet, clearWallets } = useWalletContext();
  const { toast } = useToast();

  const [vanityPrefix, setVanityPrefix] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [vanitySearching, setVanitySearching] = useState(false);
  const [vanityAttempts, setVanityAttempts] = useState(0);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
    };
  }, []);

  const handleVanityGenerate = useCallback(() => {
    if (!vanityPrefix.trim()) return;

    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]+$/;
    if (!base58Regex.test(vanityPrefix)) {
      toast({
        title: "Invalid Characters",
        description: "Only Base58 characters allowed (no 0, O, I, l)",
        variant: "destructive",
      });
      return;
    }

    setVanitySearching(true);
    setVanityAttempts(0);

    const worker = new Worker(
      new URL("../workers/vanity-worker.ts", import.meta.url),
      { type: "module" }
    );
    workerRef.current = worker;

    worker.onmessage = (e) => {
      const data = e.data;
      if (data.type === "progress") {
        setVanityAttempts(data.attempts);
      } else if (data.type === "found") {
        setVanitySearching(false);
        setVanityAttempts(data.attempts);
        addWallet(data.publicKey, data.secretKey);
        toast({
          title: "Custom CA Found!",
          description: `Found "${vanityPrefix}..." after ${data.attempts.toLocaleString()} attempts!`,
          className: "border-[#14F195] text-[#14F195]",
        });
        worker.terminate();
        workerRef.current = null;
      } else if (data.type === "timeout") {
        setVanitySearching(false);
        toast({
          title: "Search Timed Out",
          description: `Could not find "${vanityPrefix}..." after ${data.attempts.toLocaleString()} attempts. Try a shorter prefix.`,
          variant: "destructive",
        });
        worker.terminate();
        workerRef.current = null;
      }
    };

    worker.onerror = () => {
      setVanitySearching(false);
      toast({
        title: "Error",
        description: "Search failed unexpectedly.",
        variant: "destructive",
      });
      worker.terminate();
      workerRef.current = null;
    };

    worker.postMessage({ prefix: vanityPrefix, caseSensitive });
  }, [vanityPrefix, caseSensitive, addWallet, toast]);

  const handleVanityCancel = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
    setVanitySearching(false);
  };

  const handleDownload = () => {
    if (wallets.length === 0) return;

    const exportData = wallets.map((w) => ({
      publicKey: w.publicKey,
      secretKey: w.secretKey,
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    saveAs(blob, `custom-ca-keys-${new Date().toISOString().split("T")[0]}.json`);

    toast({
      title: "Downloaded",
      description: "Keys saved to your device.",
    });
  };

  const handleClear = () => {
    if (!confirm("Are you sure? This will remove all addresses from this session. Make sure you have saved your keys first.")) return;
    clearWallets();
    toast({ title: "Session Cleared" });
  };

  return (
    <div className="min-h-screen bg-[url('https://images.unsplash.com/photo-1639762681485-074b7f938ba0?q=80&w=2832&auto=format&fit=crop')] bg-cover bg-fixed bg-center">
      <div className="min-h-screen bg-background/90 backdrop-blur-sm px-4 py-8 md:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-12">

          <header className="text-center space-y-4 pt-10">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-2"
            >
              <img src="/logo.jpg" alt="Mintly" className="w-16 h-16 rounded-2xl mx-auto" data-testid="img-logo" />
              <span className="block text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#9945FF] to-[#14F195] mt-2" data-testid="text-brand-name">Mintly</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl md:text-6xl font-black tracking-tight"
              data-testid="text-main-title"
            >
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#9945FF] to-[#14F195]">
                Custom CA
              </span>
              <span className="text-white ml-2">Generator</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-lg text-muted-foreground max-w-lg mx-auto"
              data-testid="text-main-description"
            >
              Get your own custom contract address for your token.
              <br className="hidden md:block" />
              Stand out, look unique, and build trust from day one.
            </motion.p>
          </header>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="glass-panel rounded-2xl p-4 md:p-5 border border-[#14F195]/20 bg-[#14F195]/5"
            data-testid="security-notice"
          >
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#14F195] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#14F195]">100% Client-Side Generation</p>
                <p className="text-xs text-muted-foreground">
                  All keys are generated directly in your browser. Your private keys never leave your device and are never sent to any server.
                  We do not store or have access to your keys. Make sure to save them yourself — once you close or refresh the page, they are gone forever.
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="glass-panel rounded-2xl p-6 md:p-8 space-y-6"
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-gradient-to-br from-[#9945FF]/20 to-[#14F195]/20 border border-white/10">
                <Target className="w-5 h-5 text-[#14F195]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white" data-testid="text-vanity-title">Generate Custom CA</h2>
                <p className="text-xs text-muted-foreground">Choose a prefix for your token's contract address</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="w-full md:flex-1 space-y-2">
                <label className="text-sm font-medium text-muted-foreground ml-1">
                  CA Prefix (1-6 chars, Base58)
                </label>
                <Input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. PUMP"
                  value={vanityPrefix}
                  onChange={(e) => setVanityPrefix(e.target.value)}
                  disabled={vanitySearching}
                  className="h-12 bg-black/20 border-white/10 text-lg font-mono focus:border-[#14F195] focus:ring-[#14F195]/20 uppercase"
                  data-testid="input-vanity-prefix"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none mb-1 md:mb-0 md:pb-1" data-testid="toggle-case-sensitive">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(e) => setCaseSensitive(e.target.checked)}
                  disabled={vanitySearching}
                  className="w-4 h-4 rounded border-white/20 bg-black/20 text-[#14F195] focus:ring-[#14F195]/20 accent-[#14F195]"
                />
                <span className="text-sm text-muted-foreground whitespace-nowrap">Case sensitive</span>
              </label>

              {vanitySearching ? (
                <Button
                  size="lg"
                  className="h-12 px-8 bg-red-600 hover:bg-red-700 text-white font-bold text-base w-full md:w-auto"
                  onClick={handleVanityCancel}
                  data-testid="button-vanity-cancel"
                >
                  <X className="mr-2 h-5 w-5" /> Cancel
                </Button>
              ) : (
                <Button
                  size="lg"
                  className="h-12 px-8 bg-gradient-to-r from-[#14F195] to-[#10C477] text-black shadow-lg shadow-[#14F195]/25 font-bold text-base w-full md:w-auto"
                  onClick={handleVanityGenerate}
                  disabled={!vanityPrefix.trim()}
                  data-testid="button-vanity-generate"
                >
                  <Search className="mr-2 h-5 w-5" /> Find Address
                </Button>
              )}
            </div>

            {vanitySearching && (
              <div className="space-y-3 pt-2 animate-in fade-in duration-300" data-testid="vanity-progress">
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-[#14F195] animate-spin" />
                  <span className="text-sm text-muted-foreground">
                    Searching for <span className="text-white font-mono font-bold">"{vanityPrefix}..."</span>
                  </span>
                </div>
                <div className="bg-black/30 rounded-lg p-3 border border-white/5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs text-muted-foreground">Attempts</span>
                    <span className="font-mono text-sm text-[#14F195] font-bold" data-testid="text-vanity-attempts">
                      {vanityAttempts.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="text-xs text-muted-foreground/60 flex items-start gap-2 pt-2 border-t border-white/5">
              <span className="shrink-0 mt-0.5">*</span>
              <span>
                Longer prefixes take exponentially more time. 1-2 chars: seconds, 3 chars: minutes, 4+: could take hours.
                Invalid Base58 chars: 0 (zero), O (uppercase o), I (uppercase i), l (lowercase L).
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="glass-panel rounded-2xl p-6 md:p-8 gradient-border"
          >
            <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
              <div className="flex items-center gap-3">
                <img src="/pumpfun-logo.png" alt="Pump.fun" className="w-10 h-10 rounded-lg" data-testid="img-pumpfun-logo" />
                <div>
                  <h3 className="text-base font-bold text-white">Launch on Pump.fun</h3>
                  <p className="text-xs text-muted-foreground">Deploy your token with a custom CA directly on Pump.fun</p>
                </div>
              </div>
              <Link href="/launch">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-[#9945FF] to-[#14F195] text-white font-bold shadow-lg"
                  data-testid="button-go-to-launch"
                >
                  <Rocket className="mr-2 h-4 w-4" /> Launch Token
                </Button>
              </Link>
            </div>
          </motion.div>

          <div className="space-y-4 pb-20">
            {wallets.length > 0 && (
              <div className="flex items-center justify-between pb-2 flex-wrap gap-2">
                <div className="text-sm text-muted-foreground">
                  <span className="text-white font-bold">{wallets.length}</span> custom address{wallets.length !== 1 ? "es" : ""} generated
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleDownload}
                    className="border-white/10"
                    data-testid="button-download"
                  >
                    <Download className="mr-2 h-4 w-4" /> Export JSON
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={handleClear}
                    className="text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                    data-testid="button-clear"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {wallets.length > 0 && (
              <div className="flex items-start gap-2 text-xs text-yellow-400/80 bg-yellow-400/5 border border-yellow-400/10 rounded-lg p-3 mb-4" data-testid="save-warning">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Save your keys now! They only exist in your browser. If you close or refresh this page, all keys will be permanently lost.
                </span>
              </div>
            )}

            {wallets.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {wallets.slice().reverse().map((wallet, idx) => (
                  <WalletCard
                    key={wallet.id}
                    wallet={wallet}
                    index={wallets.length - 1 - idx}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 border-2 border-dashed border-white/5 rounded-3xl">
                <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-muted-foreground/50" />
                </div>
                <h3 className="text-xl font-medium text-white mb-2">No custom addresses yet</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                  Enter your desired prefix above and hit Find Address to generate a custom CA for your token.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
