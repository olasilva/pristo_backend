# Pristo Investments: Backend (Node, Express, Supabase)

## Local setup
1. Create a Supabase project and run `schema.sql` in **SQL Editor**.
2. Run `npm install`, copy `.env.example` to `.env`, then set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` from Supabase Settings > API. Choose a long random `ADMIN_KEY` and set `CORS_ORIGIN` to your frontend URL. Comma-separate multiple allowed frontend origins.
3. Run `npm start` (API on port 5000). Never expose the service key in the frontend.

The SQL grants the backend's `service_role` the table permissions it needs while keeping row-level security enabled. The sample listing inserts in `schema.sql` can be run repeatedly without adding duplicate sample listings.

## Deploy to Render
1. Push this project, including `render.yaml`, to a GitHub or GitLab repository.
2. In Render, choose **New > Blueprint**, connect the repository, and deploy the `pristo-backend` web service defined in `render.yaml`.
3. When prompted, provide these environment variables in Render:
   - `SUPABASE_URL`: your Supabase project URL.
   - `SUPABASE_SERVICE_KEY`: the Supabase `service_role` key. Keep it private.
   - `ADMIN_KEY`: a long, unique random secret for admin API requests.
   - `CORS_ORIGIN`: your deployed frontend origin, including `https://` and without a trailing slash. For multiple origins, separate them with commas.
4. Run `schema.sql` in Supabase if you have not already. Render will deploy the API and use `/api/health` for its health check. Render supplies the `PORT` value automatically.
5. After deployment, use `https://<your-render-service>.onrender.com` as the API base URL in your frontend.

The service's free plan may spin down after inactivity, so its first request after a quiet period can take longer.

Public: `GET /api/listings?category=&q=&maxPrice=`, `GET /api/listings/:id`, `POST /api/inquiries`.
Admin (header `x-admin-key`): `POST`/`PUT`/`DELETE /api/admin/listings`, `GET /api/admin/inquiries`.
