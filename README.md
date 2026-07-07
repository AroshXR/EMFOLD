# EMFOLD

EMFOLD is split into two npm workspaces:

- `frontend/` - Vite React app
- `backend/` - Express API with MongoDB

## Commands

Run from the repo root:

```bash
npm run setup:env
npm run dev
npm run build
npm run api:dev
npm run db:init
```

The frontend runs on `http://127.0.0.1:5173`.
The backend API runs on `http://localhost:3000`.
Set `MONGODB_URI` in `backend/.env` before starting the backend.
Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` to create the single admin login.

Or copy environment examples manually:

```powershell
Copy-Item frontend\.env.example frontend\.env
Copy-Item backend\.env.example backend\.env
```
