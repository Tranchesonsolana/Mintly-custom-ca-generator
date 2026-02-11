# Mintly - Custom CA Generator

Generate custom Solana contract addresses (vanity addresses) for token launches on Pump.fun.

## Features

- **Custom Prefix** - Choose 1-6 character prefix for your token's contract address
- **Browser-Side Generation** - All key generation happens in your browser. Private keys never leave your device
- **Multi-Thread Search** - Uses all CPU cores for faster address generation
- **Wallet Connect** - Connect Phantom or Solflare to sign transactions securely
- **One-Click Launch** - Deploy your token directly to Pump.fun

## How It Works

1. Enter your desired prefix (e.g. "PUMP", "SOL")
2. Click "Find Address" - the app searches using multiple threads
3. Save your generated keys securely
4. Go to Launch page, fill in token details
5. Connect your wallet and launch on Pump.fun

## Security

- Private keys are generated client-side in a Web Worker
- Deployer wallet never exposes private key - signs via wallet extension only
- No keys are stored on any server or database

## Live Site

[https://mintly.it.com](https://mintly.it.com/)

## Links

- Twitter: [@MINTLYCOM](https://x.com/MINTLYCOM)
