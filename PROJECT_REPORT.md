# Closetly — Smart Wardrobe Organizer

## Project details

- **Student:** VALLABH P
- **USN:** 1AT24CS243
- **Class:** CSE D, 5th Semester
- **Guide:** Prof. Harshitha S, Assistant Professor, CSE Department
- **Stack:** React + Vite, Node.js + Express, MongoDB + Mongoose

## Abstract

Closetly is a responsive wardrobe organizer that helps an individual record clothing, build reusable outfits, plan looks by date, and keep track of favourites and wear frequency. It provides account authentication and user-scoped data access, so one account cannot browse another account's wardrobe.

## Problem and objectives

People may own many items but forget what is available or how to combine them. Closetly provides a visual inventory and reusable outfit planner to reduce that friction. The project objectives are secure accounts, clothing CRUD and search, outfit composition, date-based planning, favourites, image uploads, and a clear responsive interface.

## Main workflows

1. Register or sign in.
2. Add, search, filter, edit, favourite, and remove clothing pieces.
3. Combine wardrobe pieces into an outfit and choose its occasion.
4. Save an outfit to a date in the weekly planner.
5. Mark an outfit as worn; each included clothing item records its wear count and latest wear date.
6. Review recent pieces, category totals, favourite looks, and sample inspiration on the dashboard.

## Architecture

The React/Vite client handles navigation, forms, validation feedback, loading states, and API requests. The Express API exposes JSON routes, checks signed JWTs, validates input, and scopes database operations to the authenticated user's ID. Mongoose stores users, clothing, outfits, and plans in MongoDB. Multer holds incoming image data in memory; the API validates file signatures and uploads production images to Cloudinary. Local development can store image data URLs in MongoDB. Vercel serves the client and Express API as separate projects; MongoDB Atlas is the hosted database.

## Data design

- **User:** name, normalized unique email, bcrypt password hash.
- **Clothing:** user reference, name/category/type/colour/brand/size/season, image URL and Cloudinary public ID, description, favourite, wear count and last-worn timestamp.
- **Outfit:** user reference, name, clothing references, occasion and favourite state.
- **OutfitPlan:** user reference, `YYYY-MM-DD` date and outfit reference; unique user/date index.

Deletion cleanup removes clothing references from outfits and clears planner entries when an outfit is deleted. API filters prevent cross-account reads and writes.

## Security and validation

Passwords are bcrypt-hashed and session JWTs expire after seven days. Private routes require a bearer token. User references are derived from verified tokens, not trusted from request bodies. Inputs use schema/API validation; image uploads are size limited and checked against JPEG, PNG, WebP, or GIF signatures. Production environment secrets remain in Vercel settings. Cloudinary image delivery URLs are public, so the app is intended for clothing imagery, not personal or sensitive photos.

## Evaluation evidence

The rubric maps to the implementation as follows: planning and workflows are described above and in [PROJECT_PLAN.md](PROJECT_PLAN.md); the responsive interface is in `client/src`; routes and business logic are in `server/src`; MongoDB schemas are in `server/src/models.js`; test coverage and actual results are recorded in [TESTING.md](TESTING.md); hosting configuration is in [DEPLOYMENT.md](DEPLOYMENT.md).

Local unit/startup tests passed (8 passed, 0 failed) and the Vite production build passed. The MongoDB-backed API integration suite was skipped because no disposable test database is configured. The Vercel dashboard currently reports 100% function errors; production environment has Atlas and JWT entries but lacks Cloudinary settings. Live API health and complete hosted workflows are therefore not yet verified. See [TESTING.md](TESTING.md) for the evidence and [DEPLOYMENT.md](DEPLOYMENT.md) for the remaining configuration.

## Limitations and future work

The first version tracks clothing-level wear counts rather than a full wear history timeline. Cloudinary image URLs are public. Future improvements could add private signed delivery, outfit wear history, reminders, richer accessibility checks, and an opt-in weather-aware planner.

## Run and API references

See [README.md](README.md) for local setup, [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for request/response routes, [DEPLOYMENT.md](DEPLOYMENT.md) for live hosting configuration, and [TESTING.md](TESTING.md) for reproducible verification.
