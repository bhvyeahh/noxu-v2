# Day 3 delivery

Based on `Noxu-Day-02-Dark-Full.zip` from the existing conversation; no changes to the original archived project. Complete fresh source and merge patch provided. The patch updates package.json, environment example (not local secrets), Next config and landing/setup pages, and adds authentication, account UI, SQL, tests and docs. Run npm install after extracting. No credentials or generated dependency tree included.

Verification in the packaging environment: 28 TypeScript/TSX source files parsed without syntax diagnostics; 18 pure validation assertions passed (age boundary, malformed dates, email, password length, UTF-8 bytes, profile validation). Dependency registry access failed with EAI_AGAIN; lint, dependency-aware typecheck, real Next build, live React/SSR, OAuth, email delivery, SQL execution, storage and RLS tests remain pending on the user's development environment. No claims of a successful live deployment or verified runtime. The migration includes rollback-based owner isolation test instructions for two actual accounts.

Design decisions: a concise grouped onboarding form instead of a multi-screen wizard; optional photo saved independently; verified account required for early-access opt-in; Google sign-in disabled by default; private profiles until later safety work. No real plans, chat, payment or public launch yet.
