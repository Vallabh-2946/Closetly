# Run Closetly on your Windows computer

## 1. Open the project folder

Open PowerShell and run:

```powershell
cd "C:\Users\valla\Documents\Codex\2026-12-08\build-a-full-stack-web-application"
```

Install dependencies once:

```powershell
npm run install:all
```

## 2. Configure MongoDB

Create the server environment file:

```powershell
if (-not (Test-Path server\.env)) { Copy-Item .env.example server\.env }
notepad server\.env
```

In `server/.env`, set `MONGODB_URI` to either your local MongoDB address or your MongoDB Atlas connection string. For a local install, it is usually:

```text
MONGODB_URI=mongodb://127.0.0.1:27017/closetly
```

Set `JWT_SECRET` to a long random value. Keep the file private; it is ignored by Git and should never be pasted into chat. Save and close Notepad.

For local MongoDB, install [MongoDB Community Server for Windows](https://www.mongodb.com/docs/manual/administration/install-community-windows/) and select **Install MongoD as a Service** in the installer. MongoDB Compass is only a database viewer; it does not start the server. If already installed, open PowerShell as Administrator and run:

```powershell
net start MongoDB
```

Check the local database port before starting Closetly:

```powershell
Test-NetConnection 127.0.0.1 -Port 27017
```

If MongoDB cannot be installed locally, set `MONGODB_URI` to a MongoDB Atlas connection string instead.

## 3. Start the API and website

From the same PowerShell window, run:

```powershell
npm run start:local
```

Leave this window open. It starts the Express API and Vite website together. Open the `Local` URL Vite prints (usually `http://localhost:5173`) in Chrome or another browser:

The usual address is `http://localhost:5173`; if that port is occupied, use the alternative `Local` address Vite prints.

Register or sign in. On an empty account, select **Add sample data** on the dashboard to add the demonstration wardrobe and outfits. Sample data is stored in the MongoDB database selected by `MONGODB_URI`; use the same URI each time to see the same account data.

## If a port is already in use

`start:local` finds a free API port automatically. If you want to start services manually and port 5000 is in use, press `Ctrl+C` in the app terminal and run:

```powershell
$env:PORT = '5001'
$env:VITE_DEV_API_TARGET = 'http://127.0.0.1:5001'
npm run dev
```

Vite may choose another available browser port (such as 5175); open the `Local` address it prints. These environment settings apply only to that PowerShell window. To stop the app, press `Ctrl+C` there.

## Stop Closetly

Press `Ctrl+C` in the PowerShell window running `npm run start:local`.
