# 🌌 Stellarcade

[![Lint Codebase](https://github.com/theblockcade/stellarcade/actions/workflows/lint.yml/badge.svg)](https://github.com/theblockcade/stellarcade/actions/workflows/lint.yml)
[![Test Backend API](https://github.com/theblockcade/stellarcade/actions/workflows/test-backend.yml/badge.svg)](https://github.com/theblockcade/stellarcade/actions/workflows/test-backend.yml)
[![Test Contracts](https://github.com/theblockcade/stellarcade/actions/workflows/test-contracts.yml/badge.svg)](https://github.com/theblockcade/stellarcade/actions/workflows/test-contracts.yml)
[![Test Frontend App](https://github.com/theblockcade/stellarcade/actions/workflows/test-web.yml/badge.svg)](https://github.com/theblockcade/stellarcade/actions/workflows/test-web.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

**StellarCade** is an experimental, open-source arcade project built around Stellar and Soroban. Its current public browser experience includes **Signal Run**, a free daily skill puzzle that runs entirely in the browser. The other game entries and on-chain subsystems are experimental Testnet work; this is not a production money gaming service.

## What you can use today

- **[Play Signal Run](https://www.stellarcade.xyz/play/signal-run)**: three deterministic route puzzles each UTC day, with a 90-second run or untimed practice. No account, wallet, money, tokens, stakes, prizes or leaderboard.
- **[Games Arena](https://www.stellarcade.xyz/games)**: the guest game plus a read-only catalogue of three unverified Testnet entries.
- **Source and development**: frontend, backend, SDK and Soroban contract code, with automated tests and a source-backed [contract workspace inventory](contracts/STATUS.md). Tests are not an external security audit, proof of live availability, or a guarantee of game fairness.

## 📊 Project Usage & Community

- **Web app**: [stellarcade.xyz](https://stellarcade.xyz)
- **TypeScript SDK**: [`@stellarcade/sdk` on npm](https://www.npmjs.com/package/@stellarcade/sdk)
- **Community-built**: [contributors](https://github.com/theblockcade/stellarcade/graphs/contributors) and [merged pull requests](https://github.com/theblockcade/stellarcade/pulls?q=is%3Apr+is%3Amerged).
- **Release notes**: [GitHub Releases](https://github.com/theblockcade/stellarcade/releases)

StellarCade is pre-1.0 software; its on-chain scope is Stellar Testnet only.

## Runtime status and configured Testnet references

> **Known incident:** the scheduled Testnet smoke checks are failing; follow [#1890](https://github.com/theblockcade/stellarcade/issues/1890) for the current incident and evidence. Do not treat a configured endpoint, a committed contract identifier, a deployed web page or a green source build as proof of end-to-end service readiness.

| Component | Configured reference | Current scope |
| --- | --- | --- |
| Guest arcade | [Signal Run](https://www.stellarcade.xyz/play/signal-run) | Independent browser-local skill game |
| Backend API | `https://stellarcade-backend.onrender.com/api` | End-to-end readiness unverified; see #1890 |
| Arbiter | [stellarcade-arbiter](https://github.com/theblockcade/stellarcade-arbiter) | Experimental service; end-to-end readiness unverified |
| Telegram integration | [stellarcade-bot](https://github.com/theblockcade/stellarcade-bot) | Configured handle `@StellarcadeOfficialBot`; end-to-end readiness unverified |
| TypeScript SDK and documentation site | [stellarcade-sdk](https://github.com/theblockcade/stellarcade-sdk) | SDK source; not proof of service availability |
| Contract deployment references | [Committed Testnet manifest](deployments/testnet.json) | Historical configuration, not verified live deployments or current balances |

For contributor configuration consistency, the committed manifest currently records these identifiers. They are **configuration values, not proof of present deployment, funding or runtime status**.

| Manifest key | Recorded Testnet value |
| --- | --- |
| coinFlip | CCU2WUPDNHOAKODQESXHRTK2PRU7MPXHPSY3ICVX34ESIQS7S6WU4OTQ |
| randomGenerator | CB5MKKCPFYDSH6AUTTS4LSZQKWWWV55KSQZGJ3R3R6VGDF4S3JUDWH7Z |
| diceRoll | Not configured |

Stellar Testnet is separate from Mainnet, uses test assets with no real-world monetary value, and can be reset. See the [official Stellar network documentation](https://developers.stellar.org/docs/networks/index). No external contract audit has been published. Security, settlement and performance are not guaranteed.

## 🛠 Tech Stack

- **Smart Contracts**: Rust & Soroban SDK
- **Backend**: Node.js, Express, PostgreSQL, Redis
- **Web app**: Next.js + React (TypeScript)
- **Infrastructure**: Docker, GitHub Actions

## 📦 TypeScript SDK

StellarCade ships with an official, open-source TypeScript SDK for wallet connection, game interactions, and client-side fairness verification:

```bash
npm install @stellarcade/sdk @stellar/stellar-sdk
```

For setup and client configuration details, see the [stellarcade-sdk repository](https://github.com/TheBlockCade/stellarcade-sdk).

## 🚀 Quick Start

> **Start here:** [Guest arcade quickstart](docs/GUEST_QUICKSTART.md) runs Signal Run locally with no wallet, Docker, backend or Testnet operations. The [Testnet integration notes](docs/QUICKSTART.md) are a separate reference for experimental integration work; live readiness is not guaranteed.

### Prerequisites

- [Rust & Soroban CLI](https://soroban.stellar.org/docs/getting-started/setup)
- [Node.js (v22+)](https://nodejs.org/) and [pnpm](https://pnpm.io/) (v9)
- [Docker](https://www.docker.com/)

### Local Development Setup

For a complete local development environment:

```bash
# Clone the repository
git clone https://github.com/theblockcade/stellarcade.git
cd stellarcade

# Enable Git hooks (mirrors CI checks locally)
git config core.hooksPath .githooks

# Start all services (PostgreSQL, Redis, Backend)
docker-compose up -d

# Build contracts
cd contracts && soroban contract build && cd ..

# Set up backend
cd backend && npm install && npm run migrate && cd ..

# Install web app dependencies (from the repository root)
pnpm install
```

See the complete [Setup Guide](docs/SETUP.md) for detailed instructions, verification steps, and troubleshooting.

## 📁 Project Structure

```
stellarcade/
├── contracts/          # Soroban smart contracts (Rust)
│   ├── prize-pool/    # Prize pool management
│   ├── coin-flip/     # Coin flip game
│   ├── random-generator/  # Provably fair RNG
│   └── ...
├── backend/           # Node.js API server
│   ├── src/          # Source code
│   ├── migrations/   # Database migrations
│   └── tests/        # API tests
├── apps/
│   └── web/          # Next.js web app
├── packages/          # Shared packages (design tokens)
├── tools/             # Developer tools
├── experimental/      # Unsupported community experiments
├── docs/             # Documentation
└── scripts/          # Utility scripts
```

## 📚 Documentation

| Document                                   | Description                      |
| ------------------------------------------ | -------------------------------- |
| [Guest arcade quickstart](docs/GUEST_QUICKSTART.md) | Run the browser-only skill game locally |
| [Setup Guide](docs/SETUP.md)               | Complete local development setup |
| [Architecture](docs/ARCHITECTURE.md)       | System design and components     |
| [API Reference](docs/API_DOCUMENTATION.md) | REST API documentation           |
| [Game Rules](docs/GAME_RULES.md)           | Experimental design reference, not live status |
| [Deployment](docs/DEPLOYMENT.md)           | Deployment reference, not a readiness claim |
| [Incident Runbook](docs/runbook.md)        | Oracle / indexer / RPC incidents |
| [Contributing](CONTRIBUTING.md)            | How to contribute                |

### Subsystem Documentation

- [Backend](backend/README.md) - API server setup and development
- [Web app](apps/web/MIGRATION.md) - Next.js migration notes
- [Contracts](contracts/README.md) - Smart contract development

## 🧪 Testing

```bash
# Run contract tests
cd contracts && cargo test

# Run backend tests
cd backend && npm test

# Run web app tests
pnpm --filter @stellarcade/web test
```

## 🐳 Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Rebuild and restart
docker-compose up -d --build
```

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Enable Git hooks (`git config core.hooksPath .githooks`)
4. Make your changes and run tests
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines.

## 🛡 Security

For security concerns or to report vulnerabilities, please see our [SECURITY.md](SECURITY.md).

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 💬 Community

- [Discord Placeholder](#)
- [Twitter / X Placeholder](#)
- [Stellar Developers Foundation](https://stellar.org/developers)

## 🙏 Acknowledgments

- Built on [Stellar](https://stellar.org) and [Soroban](https://soroban.stellar.org)
- Inspired by the decentralized gaming movement
- Created with ❤️ by the community

---

_Created with ❤️ for the Stellar Ecosystem (2026)_
