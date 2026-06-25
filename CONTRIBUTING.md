# Contributing to Forge

Thank you for your interest in contributing to Forge! We welcome contributions from developers, technical writers, and researchers.

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct:

- Be respectful, inclusive, and collaborative.
- Focus on constructive feedback and clear communication.
- Respect project guidelines and architectural patterns.

## Getting Started

1. Fork the repository and clone your fork locally.
2. Ensure you have Node.js >= 20 and pnpm >= 9.
3. Install dependencies:
   ```bash
   pnpm install
   ```
4. Set up a local development database and environment variables in `.env` (refer to the [README](README.md)).
5. Create a new branch for your feature or bug fix:
   ```bash
   git checkout -b feature/my-amazing-feature
   ```

## Development Workflow

### Code Style & Quality

Forge enforces strict ESLint rules and TypeScript type checks. Before committing, ensure your code compiles:

```bash
pnpm type-check
pnpm lint
```

### Testing

Write unit tests for any new helper functions, judges, or configurations. Run unit tests via:

```bash
pnpm test
```

To run E2E Playwright tests:

```bash
pnpm test:e2e
```

### Formatting

Commit hook formats code automatically, or you can format manual files via:

```bash
pnpm format
```

## Pull Request Guidelines

- Ensure your branch is up-to-date with `main` or `master`.
- Keep changes focused. Avoid mixing unrelated bug fixes or features in a single PR.
- Write clear commit messages.
- Update documentation (`README.md`, etc.) if your changes introduce new environment variables, dependencies, or interface commands.
- Provide a clear summary in your PR describing what changed and how you verified it.
