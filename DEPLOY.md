# Deploying Finwise

This app has two parts that must be deployed separately:

- **Frontend** → Netlify (static React build)
- **Backend** → A Node.js host (Render, Railway, or Fly.io — all have free tiers)

---

## Step 1 — Deploy the Backend (e.g. Render)

1. Push your project to GitHub.
2. Go to [render.com](https://render.com) → New → Web Service.
3. Connect your repo and set:
   - **Root directory**: `backend`
   - **Build command**: `npm install`
   - **Start command**: `node server.js`
4. Add these environment variables in Render's dashboard:
   - `PORT` = `5000`
   - `JWT_SECRET` = *(a long random string)*
   - `CLIENT_URL` = *(your Netlify URL — fill in after Step 2)*
5. Deploy. Copy the Render URL (e.g. `https://finwise-api.onrender.com`).

> **Note on the database:** The backend uses sql.js (SQLite stored as a file).
> This works fine but data is lost on each redeploy. For persistent storage,
> provision a PostgreSQL database (Render has a free tier) and set `DATABASE_URL`.

---

## Step 2 — Deploy the Frontend (Netlify)

1. Go to [netlify.com](https://netlify.com) → Add new site → Import from Git.
2. Connect your repo. Netlify will auto-detect `netlify.toml` and use:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/build`
3. Under **Site configuration → Environment variables**, add:
   - `REACT_APP_API_URL` = *(your Render backend URL + `/api`)*, e.g.
     `https://finwise-api.onrender.com/api`
4. Trigger a redeploy (or it deploys automatically).

---

## Step 3 — Update Backend CORS

Once you know your Netlify URL (e.g. `https://your-app.netlify.app`):

- Go back to Render → Environment → set `CLIENT_URL` to your Netlify URL.
- Render will restart automatically.

---

## Local Development (unchanged)

```bash
# Terminal 1 — backend
cd backend
npm install
npm run dev       # runs on http://localhost:5000

# Terminal 2 — frontend
cd frontend
npm install
npm start         # runs on http://localhost:3000
```

The `proxy` in package.json was removed (it only works in dev via react-scripts).
Local dev still works because `api.js` falls back to `/api` when `REACT_APP_API_URL`
is not set — and `react-scripts start` handles the proxy via the dev server.
Wait — since proxy was removed, set a `.env.local` in the frontend folder for local dev:

```
# frontend/.env.local  (git-ignored)
REACT_APP_API_URL=http://localhost:5000/api
```
