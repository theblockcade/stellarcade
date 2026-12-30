# Stellarcade Documentation Index

Start with the [guest arcade quickstart](GUEST_QUICKSTART.md) for the verified browser-only experience. These technical documents also describe experimental Testnet components; they do not establish live readiness. Track current runtime incidents in [#1890](https://github.com/theblockcade/stellarcade/issues/1890).

## 📖 Available Guides

- **[Guest arcade quickstart](GUEST_QUICKSTART.md)**: Run Signal Run locally without a wallet or backend.
- **[Architecture](ARCHITECTURE.md)**: High-level system design, including the browser-local guest path.
- **[Design](design.md)**: Shared design tokens (`packages/tokens`), and the semantic-color drift found across frontend components.
- **[Contracts Status](../contracts/STATUS.md)**: Source-generated workspace membership and test-attribute inventory; historical heuristic classifications are not live or audit status.
- **[Game Rules](GAME_RULES.md)**: Experimental game design reference, not an availability or fairness claim.
- **[API Documentation](API_DOCUMENTATION.md)**: REST API reference for frontend integration.
- **[Setup Guide](SETUP.md)**: Local development environment configuration.
- **[Deployment](DEPLOYMENT.md)**: Deployment reference; no production readiness claim.
- **[Security](SECURITY.md)**: Best practices and vulnerability reporting.
- **[Roadmap](ROADMAP.md)**: Future vision and project milestones.
- **[Contributing Guide](CONTRIBUTING_GUIDE.md)**: Technical standards for contributors.

## 🛠 Project Structure

- `contracts/`: Soroban smart contract source code.
- `backend/`: Node.js API and database management.
- `apps/web/`: Next.js App Router frontend (the former Vite frontend was removed; see [migration history](../apps/web/MIGRATION.md)).
- `packages/tokens/`: Shared frontend design tokens.
- `scripts/`: Operational tools for deployment and setup.

---

_Stellarcade (2026)_
