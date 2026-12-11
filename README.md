# Closetly

Closetly is a full-stack personal wardrobe organiser. It includes email/password accounts, a private clothing collection with image uploads, outfit building, favourites, a weekly planner, and a summary dashboard.

## Stack

- **Client:** React 18, Vite, Lucide icons, responsive CSS
- **Server:** Node.js, Express, Mongoose, MongoDB
- **Auth:** bcrypt password hashing and signed JWTs
- **Images:** Multer validates JPEG, PNG, WebP, and GIF uploads (5 MB maximum); the image data is stored with the clothing document in MongoDB so it survives stateless hosting restarts.

## Run locally

Requirements: Node.js 18+ and a MongoDB instance (local or hosted).

1. If `server/.env` does not exist, copy `.env.example` to `server/.env`; keep any existing `.env` unchanged. Set a long, private `JWT_SECRET`. Set `MONGODB_URI` to your MongoDB connection string if it differs from the local default. The Vite dev proxy forwards `/api` to the API and `/uploads` for legacy image paths.
2. Install all dependencies from the project root:

   ```sh
   npm run install:all
   ```

3. Start the MongoDB service (on Windows, use `net start MongoDB` in an Administrator PowerShell window; if the service is missing, install [MongoDB Community Server](https://www.mongodb.com/docs/manual/administration/install-community-windows/) with **Install MongoD as a Service** selected). MongoDB Compass alone does not start the database. Then start the client and API:

   ```sh
   npm run start:local
   ```

4. Open the `Local` URL printed by Vite (usually [http://localhost:5173](http://localhost:5173)), create an account, and add your first wardrobe pieces. Use MongoDB Compass at `mongodb://127.0.0.1:27017` to inspect the `closetly` database and collections.

Vite uses port 5173 when available and chooses another open browser port if needed. Express serves the API on the first available port starting at 5000 when using `npm run start:local`, and legacy image files under `/uploads`; new uploads are stored in MongoDB. To run only one side, use `npm run dev --prefix client` or `npm run dev --prefix server` from the root. For production, build the client with `npm run build`; the no-Git hosting steps are in [DEPLOYMENT.md](DEPLOYMENT.md).

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Express port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/closetly` | MongoDB connection |
| `JWT_SECRET` | Required | Secret used to sign session tokens |
| `CLIENT_URL` | `http://localhost:5173` | Allowed browser origin for CORS |

The client accepts an optional `VITE_API_URL` (defaults to the same-origin `/api`; Vite proxies this to the API during development). `npm run start:local` picks a free API port and points Vite at it automatically. `npm run dev` remains available when you want to choose the port yourself.

## API overview

All private routes require `Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/auth/me` | Current account |
| `GET`, `POST` | `/api/clothing` | List/search/filter or upload a piece (`multipart/form-data`) |
| `PATCH`, `DELETE` | `/api/clothing/:id` | Edit or delete a piece |
| `PATCH` | `/api/clothing/:id/favourite` | Toggle a piece favourite |
| `GET`, `POST` | `/api/outfits` | List or create an outfit |
| `DELETE` | `/api/outfits/:id` | Delete an outfit |
| `PATCH` | `/api/outfits/:id/favourite` | Toggle an outfit favourite |
| `GET` | `/api/plans?from=YYYY-MM-DD&to=YYYY-MM-DD` | List plans in a date range |
| `PUT`, `DELETE` | `/api/plans/:date` | Assign or clear a date (`YYYY-MM-DD`) |
| `POST` | `/api/demo/seed` | Add eight sample pieces and three outfits to an empty account |
| `GET` | `/api/dashboard` | Counts, categories, recent pieces, and saved looks |

Every data query is scoped to the authenticated user. Clothing categories, seasons, outfit occasions, and required fields are validated by the API and Mongoose models. Deleting a clothing piece removes it from outfits; deleting an outfit clears its planned dates. Uploaded images are stored in MongoDB with a 5 MB per-image limit; for larger production collections, move them to object storage or GridFS.

An empty account can load a sample wardrobe from the Dashboard. The records are created in MongoDB under that signed-in user and can be edited or deleted like any other items. The sample action is available only while the account has no wardrobe pieces or outfits.

## Demo account

The supplied demo setup utility creates or signs into a dedicated demo account and loads sample wardrobe records:

```sh
npm run demo:setup
```

Demo login: `demo@closetly.app` / `Demo@12345`. This is separate from your personal account and is intended for local presentations. The utility uses `API_URL` if provided; otherwise it targets `http://localhost:5000/api`.

## Academic project details

| Field | Details |
| --- | --- |
| Project | Closetly — Smart Wardrobe Organizer |
| Student | VALLABH P |
| USN | 1AT24CS243 |
| Semester / section | 5th Semester / CSE D |
| Guide | Prof. Harshitha S, Assistant Professor |
| Department | Computer Science Engineering |

These details are also displayed in the app under **Settings → Academic Project**.

## Demo and evaluation materials

- [Run Closetly locally on Windows](outputs/Closetly_Run_Locally.md) includes the PowerShell setup steps and port troubleshooting.
- [Project plan and prototype](PROJECT_PLAN.md) maps requirements, workflows, screens, data design, and rubric criteria.
- [Rubric readiness](RUBRIC_STATUS.md) separates verified evidence from remaining live checks.
- [Deployment guide](DEPLOYMENT.md) deploys local folders to Vercel and Railway without a Git repository and configures MongoDB Atlas. Provider accounts and public URLs still need to be configured for live evaluation.
- [Testing checklist](TESTING_CHECKLIST.md) covers authentication, wardrobe CRUD, outfits, planner, data isolation, responsive layout, and API errors.
- [Presentation script](PRESENTATION_SCRIPT.md) contains a five-minute feature demo mapped to common evaluation sections.
- `scripts/demo-setup.mjs` prepares the dedicated demo account and sample wardrobe.
- `scripts/start-local.mjs` starts the API and Vite with an automatically selected API port.

Run the automated validation tests with `npm test`. Run the API integration suite against a disposable database whose name ends in `_test` by setting `TEST_MONGODB_URI` and running `npm run test:api`. Those tests clear that database before each case and drop it at completion. Run a production client build with `npm run build`.

## Project structure

```text
client/                 React + Vite application
  src/main.jsx           Screens, forms, API calls, and UI components
  src/styles.css         Responsive design system and layout
server/                 Express + MongoDB API
  src/index.js           Express app, error handling, API startup and MongoDB retry
  src/routes.js          API route definitions and middleware wiring
  src/controllers.js     Auth, clothing, outfit, plan, dashboard, and demo logic
  src/middleware.js      JWT authentication and image-upload validation
  src/models.js          User, Clothing, Outfit, OutfitPlan schemas
  test/                  Validation, disconnected-database, and MongoDB API tests
  uploads/               Legacy image files from earlier local runs
```
