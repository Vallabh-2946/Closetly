# Closetly testing and verification

## Automated checks

Run from the project root:

```powershell
npm test
npm run build
```

`npm test` covers validation, disconnected-database/health behavior, and image signature validation. The MongoDB API integration suite covers auth, user isolation, clothing create/update/filter/delete, invalid file uploads, outfit favorites and wear tracking, planner ownership/date validation, sample records, and dashboard counts.

To run MongoDB integration tests, set `TEST_MONGODB_URI` to a disposable database whose name ends in `_test`, then run:

```powershell
npm run test:api
```

The suite clears collections and drops that test database at completion. Never point it at the evaluation or production `closetly` database.

## Results for this revision

| Check | Result | Evidence |
| --- | --- | --- |
| Automated unit/startup tests | Passed: 8; 0 failed | `npm test` |
| MongoDB API integration suite | Skipped: no disposable MongoDB URI available; one test skipped | `npm test` reports `TEST_MONGODB_URI` requirement |
| Client production build | Passed with Vite 6.4.6 | `npm run build` |
| Live API health | Not verified from this environment; Vercel dashboard showed 100% function error rate | `https://closetly-wznh.vercel.app/api/health` |
| Live client workflows and Cloudinary upload | Blocked: production Vercel env has no Cloudinary variables | Follow [DEPLOYMENT.md](DEPLOYMENT.md) smoke checks after configuration |

The Vercel production environment currently contains `MONGODB_URI` and `JWT_SECRET` only. The dashboard also shows the production project deploys from `main`; the latest rewrite deployment is marked as errored. Shell requests to the public Vercel endpoints were blocked by the current network, so no HTTP health or workflow result is claimed here. No Atlas test database was used.

Do not mark a pending check as passed without recording the command or live URL and observed result.
