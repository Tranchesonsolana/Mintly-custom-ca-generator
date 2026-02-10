import { useState } from "react";
import { motion } from "framer-motion";
import { Copy, Eye, EyeOff, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { type ClientWallet } from "@/context/WalletContext";

interface WalletCardProps {
  wallet: ClientWallet;
  index: number;
}

export function WalletCard({ wallet, index }: WalletCardProps) {
  const [showSecret, setShowSecret] = useState(false);
  const [copiedPublic, setCopiedPublic] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const { toast } = useToast();

  const handleCopy = (text: string, isSecret: boolean) => {
    navigator.clipboard.writeText(text);
    if (isSecret) {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
      toast({
        title: "Private Key Copied",
        description: "Keep it safe! Never share your private key.",
        variant: "destructive",
      });
    } else {
      setCopiedPublic(true);
      setTimeout(() => setCopiedPublic(false), 2000);
      toast({
        title: "Address Copied",
        description: "Contract address copied to clipboard.",
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Card className="glass-panel border-white/5 p-4 md:p-6 overflow-hidden group hover:border-[#9945FF]/30 transition-all duration-300" data-testid={`card-wallet-${wallet.id}`}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground bg-white/5 px-2 py-1 rounded">
              Custom CA #{index + 1}
            </span>
            <div className="text-[10px] text-muted-foreground font-mono opacity-50">
              SOLANA
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#14F195]">Contract Address (Public Key)</label>
            <div className="flex items-center gap-2 bg-black/40 p-2.5 rounded-lg border border-white/5 group-hover:border-white/10 transition-colors">
              <code className="flex-1 font-mono text-xs md:text-sm truncate text-white/90" data-testid={`text-public-key-${wallet.id}`}>
                {wallet.publicKey}
              </code>
              <Button
                size="icon"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() => handleCopy(wallet.publicKey, false)}
                data-testid={`button-copy-public-${wallet.id}`}
              >
                {copiedPublic ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="text-xs font-medium text-[#9945FF]">Private Key</label>
              <button
                onClick={() => setShowSecret(!showSecret)}
                className="text-[10px] flex items-center gap-1 text-muted-foreground hover:text-white transition-colors"
                data-testid={`button-toggle-secret-${wallet.id}`}
              >
                {showSecret ? (
                  <>
                    <EyeOff className="h-3 w-3" /> Hide
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" /> Reveal
                  </>
                )}
              </button>
            </div>

            <div className={`
              flex items-center gap-2 bg-black/40 p-2.5 rounded-lg border border-white/5
              transition-all duration-300
              ${showSecret ? "border-red-500/20 bg-red-500/5" : ""}
            `}>
              <code className="flex-1 font-mono text-xs md:text-sm truncate text-white/90 relative">
                {showSecret ? (
                  <span className="text-red-200" data-testid={`text-secret-key-${wallet.id}`}>{wallet.secretKey}</span>
                ) : (
                  <span className="tracking-widest opacity-50">{'*'.repeat(32)}</span>
                )}
              </code>
              <Button
                size="icon"
                variant="ghost"
                className={`transition-colors ${showSecret ? "text-red-400" : "text-muted-foreground"}`}
                onClick={() => handleCopy(wallet.secretKey, true)}
                disabled={!showSecret}
                data-testid={`button-copy-secret-${wallet.id}`}
              >
                {copiedSecret ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
