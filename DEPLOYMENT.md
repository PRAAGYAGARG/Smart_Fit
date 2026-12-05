# Deploying SmartFit Publicly

SmartFit is configured for **Vercel** (frontend) and **Render** (5 Spring Boot Docker services), paired with **Neon** (always-free PostgreSQL), **MongoDB Atlas** (always-free MongoDB), and **Redpanda / Confluent / Aiven** (Kafka).

## 1. Free Cloud Databases & Kafka
1. **Neon PostgreSQL** (`https://neon.tech`, always free): Copy your JDBC connection string (`jdbc:postgresql://<host>/neondb?sslmode=require`), username, and password for `user-service`.
2. **MongoDB Atlas** (`https://www.mongodb.com/atlas`, free M0 cluster): Copy your connection string (`mongodb+srv://...`) for `MONGODB_URI`.
3. **Managed Kafka**: Create topic `activity-events` and copy bootstrap servers + SASL credentials.

## 2. Deploy Backend Services to Render
1. In the [Render Dashboard](https://dashboard.render.com/), choose **New + → Blueprint** and connect `https://github.com/PRAAGYAGARG/Smart_Fit`.
2. Render reads `render.yaml` and creates the 5 microservices.
3. Set the required environment variables:
   - `JWT_SECRET` (same 32+ char secret on `user-service` and `api-gateway`)
   - `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD` (from Neon on `user-service`)
   - `MONGODB_URI`, `KAFKA_BOOTSTRAP_SERVERS`, `SPRING_KAFKA_PROPERTIES_SASL_JAAS_CONFIG`
   - `GEMINI_API_KEY`
   - `FRONTEND_URL` (your Vercel URL, e.g. `https://smartfit-ivory.vercel.app`)

## 3. Deploy Frontend to Vercel
1. Import `PRAAGYAGARG/Smart_Fit` in [Vercel](https://vercel.com/new) with **Root Directory** set to `frontend`.
2. Add environment variable:
   - `VITE_API_BASE_URL` = `https://smartfit-api-gateway.onrender.com`
3. Deploy — `frontend/vercel.json` handles client-side routing automatically.
