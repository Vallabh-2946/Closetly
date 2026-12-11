# Closetly - Testing Checklist (rubric: Testing & Functionality, 15 marks)

Run on the **deployed** URL. Record pass/fail and keep screenshots as evidence.

| # | Module | Test | Expected | Result |
|---|--------|------|----------|--------|
| 1 | Auth | Register with valid details | Account created, lands on dashboard | |
| 2 | Auth | Register with an existing email | Clear error, no duplicate | |
| 3 | Auth | Register with short password / invalid email | Validation message | |
| 4 | Auth | Login with wrong password | Error, no token | |
| 5 | Auth | Open a private page while logged out | Redirected to login | |
| 6 | Wardrobe | Add piece with photo | Appears in list with image | |
| 7 | Wardrobe | Add piece with missing required field | Validation error | |
| 8 | Wardrobe | Upload a file over 5 MB / non-image | Rejected with message | |
| 9 | Wardrobe | Search, category and season filters | List narrows correctly | |
| 10 | Wardrobe | Edit and delete a piece | Updated; deleted piece also gone from outfits | |
| 11 | Outfits | Create outfit from 2+ pieces | Saved and listed | |
| 12 | Outfits | Favourite / delete outfit | Toggles; delete clears planner dates | |
| 13 | Planner | Assign and clear an outfit on a date | Shown / removed | |
| 14 | Dashboard | Counts match actual data | Totals correct | |
| 15 | Isolation | Log in as a second user | Cannot see the first user's data | |
| 16 | Responsive | View at 375px width | No overflow, nav usable | |
| 17 | Errors | Stop the API and use the app | Friendly error, no blank screen | |

## Suggested automated tests (strong extra marks)

- Server: Jest + Supertest + mongodb-memory-server for auth, clothing CRUD, user isolation.
- Client: Vitest + React Testing Library for the login form and a wardrobe card.
- Add `"test": "npm test --prefix server && npm test --prefix client"` to the root scripts.
