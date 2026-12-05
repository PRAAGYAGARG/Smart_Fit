# SmartFit — AI-Powered Fitness Platform

SmartFit is a full-stack microservices fitness platform built with **Spring Boot**, **Spring Cloud**, **Apache Kafka**, **PostgreSQL**, **MongoDB**, **Google Gemini API**, and **React (Vite)**.

## Architecture Overview

- **Infrastructure Services**
  - `eureka-server` (Port `8761`) — Spring Cloud Netflix Eureka service discovery registry.
  - `api-gateway` (Port `8080`) — Spring Cloud Gateway verifying HMAC-SHA256 JWT access tokens and routing traffic to downstream services.
- **Business Microservices**
  - `user-service` (Port `8081`, PostgreSQL) — User registration/login with BCrypt hashing, 15-minute JWT access tokens, and single-use rotating `HttpOnly` refresh tokens (`token_hash`, `family_id`, `user_id` indexed) with reuse/theft detection.
  - `activity-service` (Port `8082`, MongoDB + Kafka Producer) — Logs fitness activities after synchronous inter-service user validation (`WebClient` + `.block()`) and publishes events to Kafka topic `activity-events`.
  - `ai-service` (Port `8083`, MongoDB + Kafka Consumer + Gemini API) — Consumes `activity-events` (`activity-processor-group`), constructs coaching prompts, calls Google Gemini API via `WebClient`, and stores structured recommendations (muscle/fat-burn improvements, workout suggestions, diet, and safety guidelines).
- **Frontend**
  - `frontend` (Port `5173`, React + Vite + Axios) — Stores short-lived JWT access tokens strictly in JS memory, restores sessions silently on reload via `/auth/refresh` `HttpOnly` cookie, and automatically retries `401` responses after rotating tokens.

## Prerequisites

- Java 21+
- Maven 3.9+
- Node.js 20+
- Docker Desktop (for PostgreSQL, MongoDB, and Apache Kafka)
- Google Gemini API key

## Quick Start

1. **Start Infrastructure (PostgreSQL, MongoDB, Kafka)**
   ```bash
   docker compose up -d
   ```

2. **Configure Environment Variables**
   Copy `.env.example` to `.env` and set your `GEMINI_API_KEY`.

3. **Start Spring Boot Services (in order)**
   ```bash
   mvn -pl eureka-server spring-boot:run
   mvn -pl user-service spring-boot:run
   mvn -pl activity-service spring-boot:run
   mvn -pl ai-service spring-boot:run
   mvn -pl api-gateway spring-boot:run
   ```

4. **Start React Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

## Running Tests

```bash
mvn test
```
