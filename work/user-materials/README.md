# Closetly

Closetly is a full-stack personal wardrobe organiser. It includes email/password accounts, a private clothing collection with image uploads, outfit building, favourites, a weekly planner, and a summary dashboard.

## Stack

- **Client:** React 18, Vite, Lucide icons, responsive CSS
- **Server:** Node.js, Express, Mongoose, MongoDB
- **Auth:** bcrypt password hashing and signed JWTs
- **Images:** Multer uploads to `server/uploads` (5 MB maximum)

## Run locally

Requirements: Node.js 18+ and a MongoDB instance (local or hosted).

1. Copy `.env.example` to `server/.env` (and `client/.env` for `VITE_API_URL` when deploying) and set a long, private `JWT_SECRET`. Set `MONGODB_URI` to your MongoDB connection string if it differs from the local default.
2. Install dependencies from the project root:

   ```sh
   npm run install:all
   ```

3. Start MongoDB, then start the client and API:

   ```sh
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173), create an account, and add your first wardrobe pieces.

The Vite client runs on port 5173. Express serves the API and uploaded images on port 5000. To run only one side, use `npm run dev --prefix client` or `npm run dev --prefix server` from the root. For production, build the client with `npm run build`; deploy the static `client/dist` directory and the server separately, and set `CLIENT_URL` to the deployed client origin.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Express port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/closetly` | MongoDB connection |
| `JWT_SECRET` | Required | Secret used to sign session tokens |
| `CLIENT_URL` | `http://localhost:5173` | Allowed browser origin for CORS |

The client accepts an optional `VITE_API_URL` (defaults to `http://localhost:5000/api`).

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

Every data query is scoped to the authenticated user. Clothing categories, seasons, outfit occasions, and required fields are validated by the API and Mongoose models. Deleting a clothing piece removes it from outfits; deleting an outfit clears its planned dates. Images are served from `/uploads` and are local to the server instance, so use persistent storage or an object-storage service when deploying beyond a single server.

An empty account can load a sample wardrobe from the Dashboard. The records are created in MongoDB under that signed-in user and can be edited or deleted like any other items. The sample action is available only while the account has no wardrobe pieces or outfits.

## Project structure

```text
client/                 React + Vite application
  src/main.jsx           Screens, forms, API calls, and UI components
  src/styles.css         Responsive design system and layout
server/                 Express + MongoDB API
  src/index.js           Routes, auth middleware, uploads, startup
  src/models.js          User, Clothing, Outfit, OutfitPlan schemas
  uploads/               Uploaded clothing photos (created automatically)
```

## Live demo

| Part | URL |
| --- | --- |
| Frontend | _add Vercel/Netlify URL_ |
| Backend API | _add Render/Railway URL_ (`/api/dashboard` needs a token; use `/api/auth/login`) |
| Database | MongoDB Atlas (`closetly` database) |

**Demo login:** `demo@closetly.app` / `Demo@12345` (created by `npm run demo:setup`, which also loads the sample wardrobe).

## Problem statement and users

People own more clothes than they can remember, repeat the same outfits, and forget what they already have. Closetly gives students and young professionals one private place to catalogue clothing with photos, combine pieces into outfits, and plan what to wear each day of the week.

## Features by module

- **Auth:** register, login, protected routes, hashed passwords, JWT sessions
- **Wardrobe:** add/edit/delete pieces with photo upload, search, category and season filters, favourites
- **Outfits:** build looks from pieces, tag by occasion, favourite, delete
- **Planner:** assign an outfit to any date of the week, clear a date
- **Dashboard:** totals, category breakdown, recent pieces, saved looks, sample-data loader

## Presentation setup (before the demo)

1. Deploy first, then run `API_URL=https://<your-api>/api npm run demo:setup`.
2. Log in as the demo user and confirm the dashboard shows pieces and outfits.
3. Keep a second, empty account ready to show registration and the sample-data button.

## Deployment notes

- **Atlas:** create a free cluster, add a database user, allow your host's IP (or `0.0.0.0/0`), copy the SRV string into `MONGODB_URI`.
- **API (Render/Railway):** root directory `server`, build `npm install`, start `npm start`; set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`.
- **Client (Vercel/Netlify):** root `client`, build `npm run build`, output `dist`; set `VITE_API_URL=https://<api>/api`. Add an SPA rewrite to `index.html`.
- **Uploaded images:** free hosts have ephemeral disks, so photos in `server/uploads` vanish on restart or redeploy. For a reliable live demo, move uploads to Cloudinary or similar, or use demo pieces that do not depend on uploaded files.
