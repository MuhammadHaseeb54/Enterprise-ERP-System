# Deployment Guide: Vercel (Frontend), Render (Backend), and Supabase (Database)

This guide provides step-by-step instructions for deploying the **Enterprise ERP System** with:
- **Database:** Supabase (PostgreSQL)
- **Backend:** Render (NestJS API)
- **Frontend:** Vercel (Next.js)

---

## Architecture Overview

```
┌─────────────────────────────────┐
│     Vercel Deployment           │
│   (Next.js 16 App Router)       │
│  - Linked with Supabase         │
│  - NEXT_PUBLIC_API_URL ───────┐ │
└───────────────────────────────│─┘
                                │ HTTPS API Calls
                                ▼
┌─────────────────────────────────┐
│     Render Deployment           │
│      (NestJS Backend)           │
│  - Listens on 0.0.0.0:${PORT}   │
│  - Configured CORS for Vercel   │
│  - Health checks on /health     │
│  - DATABASE_URL ──────────────┐ │
└───────────────────────────────│─┘
                                │ SSL Connection
                                ▼
┌─────────────────────────────────┐
│        Supabase Project         │
│      (PostgreSQL Database)      │
│  - Auto-synchronized tables     │
│  - Seeded initial admin account │
└─────────────────────────────────┘
```

---

## Step 1: Create Your Supabase Database

1. Sign in to [Supabase](https://supabase.com).
2. Click **New Project**, choose an organization, name your project (e.g., `enterprise-erp`), set a strong database password, and choose your preferred region.
3. Once the database is provisioned, go to:
   - **Project Settings** (gear icon) -> **Database**
   - Scroll down to the **Connection string** section.
   - Select **URI**.
   - Choose **Transaction pooler** (port `6543`) or **Session pooler** (port `5432`).
   - Copy the connection URI. It will look like:
     ```text
     postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?sslmode=require
     ```
   *(Replace `[YOUR-PASSWORD]` with your actual Supabase database password).*

---

## Step 2: Deploy Backend to Render

### Option A: Using the Included `render.yaml` Blueprint (Fastest)

1. Push your repository to GitHub / GitLab.
2. Sign in to [Render](https://render.com).
3. Click **New +** -> **Blueprint**.
4. Select your repository. Render will automatically detect `render.yaml`.
5. Enter the `DATABASE_URL` you copied from Supabase.
6. Click **Apply**. Render will automatically build and deploy the NestJS API.

### Option B: Manual Web Service Creation on Render

1. Click **New +** -> **Web Service**.
2. Connect your Git repository.
3. Configure the settings:
   - **Name:** `enterprise-erp-backend`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run start:prod`
4. Add the following **Environment Variables**:
   - `NODE_ENV`: `production`
   - `PORT`: `10000`
   - `DATABASE_URL`: Your Supabase connection string from Step 1.
   - `JWT_SECRET`: A secure random 32+ character string (e.g. run `openssl rand -base64 32`).
   - `JWT_EXPIRATION`: `86400`
   - `FRONTEND_URL`: Leave empty initially, or set to your Vercel URL once deployed.
5. Click **Create Web Service**.
6. When deployment finishes, copy your Render backend URL (e.g. `https://enterprise-erp-backend.onrender.com`).
7. Verify by opening `https://enterprise-erp-backend.onrender.com/health` in your browser. You should see:
   ```json
   { "status": "ok", "uptime": 12.34, "timestamp": "..." }
   ```

---

## Step 3: Deploy Frontend to Vercel & Link Supabase

1. Sign in to [Vercel](https://vercel.com).
2. Click **Add New...** -> **Project** and import your Git repository.
3. In the configuration screen:
   - **Root Directory:** Click **Edit** and select `frontend`.
   - **Framework Preset:** `Next.js` (automatically detected).
4. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL`: Your Render backend URL (e.g., `https://enterprise-erp-backend.onrender.com/api`).
5. Click **Deploy**.
6. **Link Supabase in Vercel:**
   - Go to your project dashboard on Vercel.
   - Navigate to the **Storage** or **Integrations** tab.
   - Search for **Supabase** and click **Connect**.
   - Select your existing Supabase project. Vercel will link and automatically populate:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `POSTGRES_URL`
   - Trigger a Redeploy under **Deployments** so the new variables take effect.

---

## Step 4: Final Connection (CORS Update on Render)

1. Copy your live Vercel frontend URL (e.g., `https://enterprise-erp-frontend.vercel.app`).
2. Go back to your Render Dashboard -> select your backend service -> **Environment**.
3. Set or update `FRONTEND_URL`:
   ```text
   https://enterprise-erp-frontend.vercel.app
   ```
4. Save changes (Render will automatically redeploy).

---

## Default Admin Credentials

Upon initial database startup, the backend automatically creates tables and seeds the default administrator:
- **Email:** `admin@gmail.com`
- **Password:** `admin`

*(We recommend logging into `/admin/profile` and changing the password immediately after deployment).*
