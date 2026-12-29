# EWShop Frontend

Vite + React + TypeScript frontend for EWShop.

## Requirements

- Node.js >=24.0.0 and <25, as declared by `package.json`.
- npm 11.6.0, as declared by `packageManager`.

## Commands

Run from `frontend/`:

```sh
npm start
npm test -- --run
npx tsc --noEmit --project tsconfig.json
npm run build
```

## Architecture

The folders of `src`, how a page asks for its data and where a new page has to be named stand in
[rebuild-architecture.md](../docs/backend/rebuild-architecture.md#the-new-frontend). There are no stores: what a reader has chosen is
in the address.
