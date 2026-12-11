# Deploy Closetly without Git

The project can be deployed from the local folders with the Railway and Vercel CLIs. GitHub is not required. You will need accounts with Railway, Vercel, and MongoDB Atlas, plus a reachable Atlas database. Deploying sends the application source to those hosting providers. The Settings screen and project report contain student and guide information, so review that information before deploying publicly.

## 1. Create the MongoDB database

Create a MongoDB Atlas cluster and database user. In Atlas Network Access, allow the API host to connect. Copy the application connection string and replace its username, password, and database name. Keep the URI private.

## 2. Deploy the API to Railway

Install the [Railway CLI](https://docs.railway.com/cli), sign in with `railway login`, and create a Railway project in the dashboard or run `railway init` from the project folder. Then upload the local server folder (no Git remote is involved):

```powershell
railway up .\server --path-as-root
```

In the Railway service settings, set the start command to `npm start` if it is not detected automatically. Add these service variables in Railway's dashboard:

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Atlas application connection string |
| `JWT_SECRET` | A long random secret; generate a unique production value |
| `CLIENT_URL` | Exact deployed Vercel origin, such as `https://closetly-yourname.vercel.app` |

The API stores uploaded photos in MongoDB documents, so uploads survive restarts without a host filesystem volume. Review Atlas storage limits before adding many large photos.

Generate a public domain from the Railway service settings (or `railway domain`). When the service is live, confirm `https://<api-host>/api/health` returns `{"ok":true,"database":"connected"}`.

## 3. Deploy the client to Vercel

Install the [Vercel CLI](https://vercel.com/docs/projects/deploy-from-cli), sign in using `vercel login`, then deploy the local client folder:

```powershell
vercel .\client
```

When prompted, select or create a Vercel project. Set the Vite build command to `npm run build`, the output directory to `dist`, and set this build environment variable in the Vercel project settings:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://<api-host>/api` |

After the preview works, publish with `vercel .\client --prod`. Set the final Vercel origin as Railway's `CLIENT_URL` and redeploy the API. The browser must use HTTPS for both services.

## 4. Verify the deployed app

Create a fresh account with a unique test email. Add a clothing item and photo, edit it, favourite it, build an outfit, assign it to a day, and verify the dashboard counts. Confirm a second account sees no first-account records. Use the full checklist in `TESTING_CHECKLIST.md`; capture screenshots and record the live URLs for the evaluation.

Do not put Atlas credentials, JWT secrets, or account passwords in project files or paste them into chat. Use the hosting providers' secret environment-variable settings. For future updates, run `railway up .\server --path-as-root` and `vercel .\client --prod` again from this local project.
