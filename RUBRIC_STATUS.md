# Closetly — Rubric Readiness

This is an evidence checklist, not a predicted mark. A live URL and test evidence are required for final evaluation.

| Criterion | Marks | Implementation evidence | Current verification |
| --- | ---: | --- | --- |
| Prototype & project planning | 15 | Problem, user requirements, workflow, screen map, and data design in `PROJECT_PLAN.md` | Documentation present |
| Frontend design (React) | 20 | Login/registration, dashboard, wardrobe, outfit creator, weekly planner, favourites, settings, responsive CSS | Production build passes; mobile visual walkthrough remains |
| Backend implementation (Node) | 20 | Modular Express routes and controllers, JWT/bcrypt, validation, user scoping, upload handling, API error responses, startup/database retry, automatic local port selection | Syntax, disconnected-database API checks, and port-conflict startup smoke test pass; full API integration suite awaits a test database |
| MongoDB integration | 15 | Mongoose models and MongoDB persistence for user, clothing, outfit, and plan records; uploaded image data is stored with its clothing record | Models/source inspected; live database CRUD remains to be demonstrated |
| Testing & functionality | 15 | Utility tests, disconnected-database API checks, API integration tests, and a 17-step manual checklist | Five automated checks pass; one integration suite is skipped without `TEST_MONGODB_URI`; live manual checks remain |
| Deployment | 15 | Local-folder Railway API and Vercel client deployment steps plus Atlas setup in `DEPLOYMENT.md` | Not deployed; provider accounts, public URLs, and deployed flow still required |

## Checks run while preparing this project

- `npm test`: 5 passing checks covering email normalization, calendar-date validation, update-field ownership protection, and helpful API responses when MongoDB is disconnected; 1 database integration suite is skipped without a dedicated test URI.
- API startup now listens before connecting to MongoDB, retries connection, reports health status, and responds with a JSON 503 when MongoDB is unavailable.
- `npm run start:local` was smoke-tested with port 5000 occupied: the API selected port 5001 and Vite started on its printed local URL.
- `npm run build`: Vite production build passes.
- `node --check` on server, test, and Vite configuration files: passes.
- Previously observed signed-in account sample state: 8 clothing pieces and 3 outfits.

## To complete the live rubric demonstration

1. Create a dedicated disposable database whose name ends in `_test`, set `TEST_MONGODB_URI`, and run `npm run test:api`.
2. Deploy MongoDB Atlas, the Railway API, and the Vercel client using `DEPLOYMENT.md` (no Git repository is needed).
3. Run the checklist against the deployed URL, view the app at 375px width, save screenshots, and record the final URLs here.
