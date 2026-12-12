# Closetly API documentation

Base URL locally: `http://localhost:<API_PORT>/api` (the local launcher prints the chosen port). Render production default: `https://closetly-api.onrender.com/api`.

All routes are JSON unless stated. Private routes require `Authorization: Bearer <JWT>`. User-owned records are always filtered by the authenticated user ID. Dates use `YYYY-MM-DD`; image uploads use `multipart/form-data` with the field name `image`.

## Authentication and health

| Method | Path | Auth | Request | Success |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/register` | No | `{ "name": "Alex", "email": "alex@example.com", "password": "at-least-8-chars" }` | 201 `{ token, user }` |
| `POST` | `/auth/login` | No | `{ "email": "alex@example.com", "password": "…" }` | 200 `{ token, user }` |
| `GET` | `/auth/me` | Yes | — | 200 `{ id, name, email }` |
| `GET` | `/health` | No | — | 200 when DB connected; 503 if app is reachable but DB is disconnected |

Passwords are bcrypt-hashed. JWTs expire after seven days. Never store or log a password or token in application logs.

Health while running but disconnected: `{"ok":false,"app":"ok","database":"disconnected","imageStorage":"mongodb","message":"…"}`. Connected in production: `{"ok":true,"app":"ok","database":"connected","imageStorage":"cloudinary"}`. A reachable production function with missing settings returns HTTP 503 and lists only the missing environment variable names.

## Clothing

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/clothing` | Yes | List; optional `search`, `category`, `colour`, `season` query filters |
| `POST` | `/clothing` | Yes | Create with JSON fields or multipart fields and optional `image` |
| `PATCH` | `/clothing/:id` | Yes | Update allowed clothing fields, optionally replace `image` |
| `DELETE` | `/clothing/:id` | Yes | Delete item, remove it from the user's outfits, and clean up its Cloudinary image |
| `PATCH` | `/clothing/:id/favourite` | Yes | Toggle `isFavourite` |

Fields: `name` (required, max 80), `category` (required: Shirts, T-shirts, Trousers, Jeans, Jackets, Hoodies, Shoes, Accessories, Other), `type`, `colour`, `brand`, `size`, `season` (Spring, Summer, Autumn, Winter, All season), `description` (max 500), `image`, `isFavourite`, `wearCount`, `lastWorn`.

Uploads accept JPEG, PNG, WebP, or GIF, max 5 MB, and verify the file's magic bytes against the declared MIME type. Production stores uploads in Cloudinary and returns `image` (secure URL) and `imagePublicId`. Local development uses a MongoDB data URL. The Cloudinary production URL is public; avoid sensitive imagery.

Example filter: `GET /clothing?category=Shirts&colour=Blue&season=Spring&search=Oxford`.

## Outfits and wear tracking

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/outfits` | Yes | List outfits with owned clothing items populated |
| `POST` | `/outfits` | Yes | `{ "name": "Campus casual", "occasion": "College", "clothingItems": ["<id>"] }` |
| `DELETE` | `/outfits/:id` | Yes | Delete outfit and its planned dates |
| `PATCH` | `/outfits/:id/favourite` | Yes | Toggle `isFavourite` |
| `POST` | `/outfits/:id/wear` | Yes | Increment `wearCount` and set `lastWorn` on the outfit's owned clothing items |

Occasions: Casual, College, Party, Formal, Travel. An outfit must contain at least one clothing item owned by the current user. Wear response: `{ success, message, outfitName, itemsUpdated, wornAt }`.

## Planner, dashboard, and sample data

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/plans?from=YYYY-MM-DD&to=YYYY-MM-DD` | Yes | List this user's plans in an optional inclusive range |
| `PUT` | `/plans/:date` | Yes | `{ "outfitId": "<owned-outfit-id>" }`; upserts one outfit per date |
| `DELETE` | `/plans/:date` | Yes | Clear this date |
| `GET` | `/dashboard` | Yes | Counts, category summary, recent clothing, favourite outfits/inspiration |
| `POST` | `/demo/seed` | Yes | Add eight sample pieces and three outfits only if wardrobe is empty |

## Error responses

Errors use `{ "message": "…" }`. Common statuses: 400 invalid input/date/file signature, 401 missing/expired JWT, 404 record not owned or missing, 409 duplicate email, 503 unavailable MongoDB or missing production image-storage configuration, 502 Cloudinary upload failure, and 500 unexpected server error. The API never accepts a client-provided `userId` as authority.
