# Closetly — Project Plan and Prototype

## Problem and target users

Closetly helps people who own a varied wardrobe keep track of clothing, rediscover combinations, and plan outfits ahead. The primary user is an individual who wants a private, searchable wardrobe on desktop or mobile.

## Goals and requirements

- Register and sign in with validated account details; keep each account's records private.
- Add, view, edit, search, filter, favourite, and delete wardrobe pieces with optional photos.
- Combine owned pieces into named outfits, save favourites, and assign outfits to calendar dates.
- Show wardrobe totals, recent additions, category counts, and outfit inspiration.
- Persist account, clothing, outfit, and planner data in MongoDB.
- Provide responsive navigation, loading states, field validation, error feedback, and delete confirmation.

## Main user workflow

```mermaid
flowchart LR
  A[Register or sign in] --> B[Add wardrobe pieces]
  B --> C[Search and filter]
  B --> D[Create an outfit]
  D --> E[Save favourites]
  D --> F[Plan the week]
  F --> G[Review dashboard]
```

## Prototype and interface map

| Screen | Main prototype elements | User action |
| --- | --- | --- |
| Welcome and sign in | Editorial wardrobe cover, account form, responsive split layout | Register or sign in |
| Dashboard | Collection and outfit counts, recent pieces, category summary, outfit inspiration | Add a piece or open another module |
| My Wardrobe | Clothing photo cards, search, category/colour/season filters | Add, edit, favourite, or delete an item |
| Outfit Creator | Saved outfit cards and a clothing picker | Name and save an outfit for an occasion |
| Outfit Planner | Seven-day calendar and saved-outfit selector | Assign or remove an outfit for a date |
| Favourites | Separate favourite clothing and outfit sections | Review or remove favourites |
| Settings | Account profile and academic project information | Review account details or sign out |

## Architecture and data

The React/Vite client uses the Express REST API. The API verifies JWTs, scopes MongoDB queries by the authenticated user ID, validates Mongoose documents, and stores uploaded photos in the same MongoDB clothing document so files persist across stateless web deployments. A 5 MB upload limit keeps each image document below MongoDB's document-size ceiling.

Collections: `users` (name, unique email, bcrypt password hash), `clothings` (owner, garment fields, image, favourite), `outfits` (owner, clothing references, occasion, favourite), and `outfitplans` (owner, ISO date, outfit reference; unique owner/date index).

## Rubric mapping

| Rubric | Project evidence |
| --- | --- |
| Prototype & planning — 15 | This document, requirements, screen map, workflow, and the welcome/dashboard prototypes |
| Frontend design — 20 | React components, neutral fashion-focused design, responsive navigation/cards, search/filter/forms |
| Backend implementation — 20 | Express API routes, authentication middleware, validation, upload handling, API errors, health endpoint |
| MongoDB integration — 15 | Mongoose schemas and owner-scoped CRUD for users, clothing, outfits, and plans |
| Testing & functionality — 15 | `TESTING_CHECKLIST.md`, automated validation tests, production client build, and recorded manual results |
| Deployment — 15 | `DEPLOYMENT.md` and `render.yaml`; local-folder Railway/Vercel/Atlas instructions avoid Git, while complete marks require public URLs and a live end-to-end demonstration |
