# Closetly - Testing Checklist (rubric: Testing & Functionality, 15 marks)

Run on the **deployed** URL. Record pass/fail and keep screenshots as evidence. Do not use a personal or production database for API integration tests; use a dedicated database name ending in `_test`.

| # | Module | Test | Expected | Result |
|---|--------|------|----------|--------|
| 1 | Auth | Register with valid details | Account created, lands on dashboard | API test: implemented; integration pending DB |
| 2 | Auth | Register with an existing email | Clear error, no duplicate | API test: implemented; integration pending DB |
| 3 | Auth | Register with short password / invalid email | Validation message | API test: implemented; integration pending DB |
| 4 | Auth | Login with wrong password | Error, no token | API test: implemented; integration pending DB |
| 5 | Auth | Open a private page while logged out | Redirected to login | Manual deployed check pending |
| 6 | Wardrobe | Add piece with photo | Appears in list with image | API test: implemented; integration pending DB |
| 7 | Wardrobe | Add piece with missing required field | Validation error | Manual deployed check pending |
| 8 | Wardrobe | Upload a file over 5 MB / non-image | Rejected with message | Manual deployed check pending |
| 9 | Wardrobe | Search, category and season filters | List narrows correctly | API route implemented; integration pending DB |
| 10 | Wardrobe | Edit and delete a piece | Updated; deleted piece also gone from outfits | API test: implemented; integration pending DB |
| 11 | Outfits | Create outfit from 2+ pieces | Saved and listed | API test: implemented; integration pending DB |
| 12 | Outfits | Favourite / delete outfit | Toggles; delete clears planner dates | API test: implemented; integration pending DB |
| 13 | Planner | Assign and clear an outfit on a date | Shown / removed | API test: implemented; integration pending DB |
| 14 | Dashboard | Counts match actual data | Totals correct | Sample account previously observed: 8 pieces, 3 outfits |
| 15 | Isolation | Log in as a second user | Cannot see the first user's data | API test: implemented; integration pending DB |
| 16 | Responsive | View at 375px width | No overflow, nav usable | CSS breakpoints present; manual deployed check pending |
| 17 | Errors | Stop the API and use the app | Friendly error, no blank screen | Friendly API error handling implemented; manual check pending |

## Automated checks provided

- `npm test` runs five checks: three input-validation checks plus health and database-backed API error checks while MongoDB is disconnected.
- `npm run test:api` runs API integration tests when `TEST_MONGODB_URI` points to a disposable database ending in `_test`. The API suite clears this database and drops it after the run.
- The local environment used to prepare the rubric has no MongoDB service, so the database-backed integration cases and full deployed manual checklist remain unverified.
