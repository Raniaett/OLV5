# OLIVESMART [OLV-5]

*Predicting Olive Yields, Empowering Precision Agriculture, Planning the Harvest*

**EMSI Marrakech — 5IIR DDSI G2 (2026–2027)**  
**Team:** Rania Et-Thami • Nassim Lazaar • Jad Charif Chakiri  
**Subject 2.3 — [OLV-5] Olive Grove Yield Forecasting Platform**

## Overview

OliveSmart [OLV-5] is an end-to-end microservices and AI platform dedicated to olive grove yield forecasting, geospatial parcel management, and harvest campaign planning. Built with **Java / Spring Boot 3.4**, a **Python AI Worker** (FastAPI, XGBoost, CatBoost, PyTorch MLP, SHAP, MLflow), and a **Next.js / Leaflet** frontend, it enforces a **Database-per-Service** architecture (PostgreSQL + PostGIS), fine-grained **Keycloak OAuth2/OIDC** parcel-level access control, asynchronous event-driven choreography via **RabbitMQ**, S3 artifact storage with **MinIO**, and full-stack observability with **Prometheus, Grafana, and Zipkin**.

## Why OliveSmart?

This project helps farmers, agronomists, and data scientists monitor olive groves, forecast yields transparently, and plan harvest logistics with confidence. The core features include:

### Geospatial Parcel & Farm Management
Manage farms, olive varieties, irrigation modes, tree counts, and GeoJSON parcel boundaries stored in **PostgreSQL + PostGIS** (`farm-service`) and visualized interactively on a **Leaflet** map.

### Harvest Declaration & Agronomic Validation (BPMN P1)
Declare parcel harvests with automated kg/ha plausibility checks and agronomic validation (`harvest-record-service`), publishing `harvest.validated` domain events across the platform.

### Anti-Leakage Agro-Climatic Feature Engineering
Assemble leak-free features strictly prior to `forecastDate` (`yield-feature-service`) using **NASA POWER**, **FAOSTAT QCL**, **FAO WaPOR**, and **Sentinel-2** data pipelines.

### Explainable AI Yield Forecasting (BPMN P2)
Trigger asynchronous (`202 Accepted`) yield forecasts (`yield-forecast-service` + `yield-ml-worker`) powered by **Optuna-tuned XGBoost, CatBoost, and PyTorch MLP**, complete with **90% conformal prediction intervals**, **SHAP feature explanations**, ablation studies, horizon comparisons (6m / 3m / 1m), and regional bias analysis tracked in **MLflow**.

### Harvest Planning & Alerting (BPMN P3)
Generate **PRUDENT**, **MEDIAN**, and **OPTIMISTIC** harvest scenarios with labor & logistics estimates (`harvest-planning-service`), detect forecast-vs-actual gaps (`plan.gap.detected`), and dispatch idempotent in-app and email alerts (`notification-service` + **MailHog**).

### Enterprise Security, Observability & DevSecOps
Enforce **Keycloak OAuth2/OIDC** JWT authentication with parcel-scoped authorization (`parcel_ids` claims) and Redis-backed API Gateway rate limiting, backed by **Prometheus**, **Grafana**, **Zipkin** distributed tracing, and automated **GitHub Actions** CI/DevSecOps (CycloneDX SBOM, Trivy SCA, Semgrep SAST).

## Built With

![Java](https://img.shields.io/badge/Java_21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot_3.4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![Spring Cloud](https://img.shields.io/badge/Spring_Cloud-6DB33F?style=for-the-badge&logo=spring&logoColor=white)
![Python](https://img.shields.io/badge/Python_3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![MLflow](https://img.shields.io/badge/MLflow-0194E2?style=for-the-badge&logo=mlflow&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Keycloak](https://img.shields.io/badge/Keycloak-4D4D4D?style=for-the-badge&logo=keycloak&logoColor=white)
![MinIO](https://img.shields.io/badge/MinIO-C72E49?style=for-the-badge&logo=minio&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-E6522C?style=for-the-badge&logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-F46800?style=for-the-badge&logo=grafana&logoColor=white)

## Software Architecture

![OliveSmart OLV-5 Microservices Architecture](docs/architecture.jpg)

### Microservices & Infrastructure Matrix

| Service | Role | Port | URL / Endpoint |
|---|---|---|---|
| **frontend** | Next.js 15 Web App + Leaflet PostGIS Map + Dashboards | `3000` | [http://localhost:3000](http://localhost:3000) |
| **api-gateway** | Spring Cloud Gateway (JWT Validation, Redis Rate Limit, Routing) | `8080` | [http://localhost:8080](http://localhost:8080) |
| **eureka-server** | Netflix Eureka Service Discovery | `8761` | [http://localhost:8761](http://localhost:8761) |
| **config-server** | Spring Cloud Config Server (`config-repo/`) | `8888` | [http://localhost:8888](http://localhost:8888) |
| **keycloak** | OAuth2 / OIDC Identity Service — Realm `OliveSmart` (`keycloak_db`) | `8180` | [http://localhost:8180](http://localhost:8180) |
| **farm-service** | Farms, PostGIS Parcels & Olive Trees (`farm_db`) | `8081` | `/api/farms`, `/api/parcels` |
| **harvest-record-service** | Harvest Declarations, kg/ha Plausibility & Validation (`harvest_db`) | `8082` | `/api/harvests` |
| **yield-feature-service** | Anti-Leakage Climate & Satellite Features (`feature_db`) | `8083` | `/api/feature-sets` |
| **yield-forecast-service** | Async `202` ML Forecast Orchestration, Conformal Intervals & SHAP (`forecast_db`) | `8084` | `/api/yield-forecasts` |
| **harvest-planning-service** | Prudent / Median / Optimistic Scenarios & Gap Detection (`planning_db`) | `8085` | `/api/scenarios`, `/api/plans/{campaign}` |
| **notification-service** | Idempotent Alerts & Email Dispatch (`notif_db`) | `8086` | `/api/notifications` |
| **yield-ml-worker** | Python FastAPI AI Worker + RabbitMQ + Optuna + SHAP | `8090` | [http://localhost:8090/docs](http://localhost:8090/docs) |
| **RabbitMQ** | Event Bus Exchange `olive.events` + DLQ `olive.dlq` | `5672` / `15672` | [http://localhost:15672](http://localhost:15672) (`olivesmart` / `olivesmart_mq`) |
| **MinIO** | S3-Compatible Storage for ML Artifacts & Datasets | `9000` / `9001` | [http://localhost:9001](http://localhost:9001) (`olivesmart_minio` / `olivesmart_minio_secret`) |
| **MLflow** | Model Registry & Experiment Tracking (`mlflow_db`) | `5000` | [http://localhost:5000](http://localhost:5000) |
| **Prometheus** | Metrics Scraping (Spring Actuator + ML Worker) | `9090` | [http://localhost:9090](http://localhost:9090) |
| **Grafana** | Pre-Provisioned Monitoring Dashboards | `3001` | [http://localhost:3001](http://localhost:3001) (`admin` / `admin_olivesmart`) |
| **Zipkin** | OpenTelemetry Distributed Tracing (`traceId`) | `9411` | [http://localhost:9411](http://localhost:9411) |
| **MailHog** | Local SMTP Catcher for `notification-service` | `1025` / `8025` | [http://localhost:8025](http://localhost:8025) |

## Table of Contents

- [Overview](#overview)
- [Why OliveSmart?](#why-olivesmart)
- [Built With](#built-with)
- [Software Architecture](#software-architecture)
- [Swagger API Documentation](#swagger-api-documentation)
- [Platform Preview](#platform-preview)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
- [Usage](#usage)
- [Demo Video](#demo-video)
- [Contributing](#contributing)
- [Contact](#contact)
- [License](#license)

---

## Swagger API Documentation

Every OliveSmart microservice exposes interactive **OpenAPI 3 / Swagger UI** documentation so developers and evaluators can explore endpoints, inspect schemas, and test requests directly from the browser.

| Microservice | Swagger UI URL | OpenAPI JSON |
|---|---|---|
| **farm-service** | [http://localhost:8081/swagger-ui.html](http://localhost:8081/swagger-ui.html) | `http://localhost:8081/v3/api-docs` |
| **harvest-record-service** | [http://localhost:8082/swagger-ui.html](http://localhost:8082/swagger-ui.html) | `http://localhost:8082/v3/api-docs` |
| **yield-feature-service** | [http://localhost:8083/swagger-ui.html](http://localhost:8083/swagger-ui.html) | `http://localhost:8083/v3/api-docs` |
| **yield-forecast-service** | [http://localhost:8084/swagger-ui.html](http://localhost:8084/swagger-ui.html) | `http://localhost:8084/v3/api-docs` |
| **harvest-planning-service** | [http://localhost:8085/swagger-ui.html](http://localhost:8085/swagger-ui.html) | `http://localhost:8085/v3/api-docs` |
| **notification-service** | [http://localhost:8086/swagger-ui.html](http://localhost:8086/swagger-ui.html) | `http://localhost:8086/v3/api-docs` |
| **yield-ml-worker (FastAPI)** | [http://localhost:8090/docs](http://localhost:8090/docs) | `http://localhost:8090/openapi.json` |

This documentation provides:
- A visual overview of all REST and ML endpoints across the microservices.
- Interactive request execution directly from the browser.
- Automatically generated OpenAPI 3 schemas and request/response DTO models.

---

## Platform Preview

### Authentication — Keycloak OAuth2 / OIDC (`OliveSmart` Realm)
![Keycloak Authentication](docs/screenshots/01-keycloak-login.jpg)

### Geospatial Parcel Map — PostGIS & Leaflet (`farm-service`)
![PostGIS Parcel Map](docs/screenshots/02-parcel-map-postgis.jpg)

### BPMN P1 — Harvest Declaration & Agronomic Validation (`harvest-record-service`)
![Harvest Records P1](docs/screenshots/03-harvest-records-p1.jpg)

### BPMN P2 — Async Yield Forecast, 90% Conformal Interval & SHAP Explainability (`yield-forecast-service` + `yield-ml-worker`)
![Yield Forecast and SHAP P2](docs/screenshots/04-yield-forecast-shap-p2.png)

### BPMN P3 — Harvest Scenarios, Logistics & Forecast-vs-Actual Tracking (`harvest-planning-service`)
![Harvest Planning P3](docs/screenshots/05-harvest-planning-p3.png)

### Scientific ML Protocol — Model Comparison, Horizons (6m / 3m / 1m), Ablation & Bias Analysis (`yield-ml-worker`)
![ML Model Comparison](docs/screenshots/06-ml-experiments-models.jpg)

![Horizons, Ablation Study & Bias Analysis](docs/screenshots/07-ml-ablation-horizons-bias.jpg)

### Idempotent Alert Center (`notification-service` + RabbitMQ `olive.events`)
![Notifications & Alerts](docs/screenshots/08-notifications-alerts.png)

---

## Getting Started

### Prerequisites

Before you begin, ensure you have the following installed:

- **Docker Desktop** (with Docker Compose v2 enabled, recommended at least **8 GB RAM** allocated to Docker)
- **Git** for version control
- **PowerShell** (Windows) or **Bash** (Linux / macOS)
- *(Optional, only if running services locally outside Docker)* **Java 21 (JDK)**, **Maven 3.9+**, **Node.js 22+**, and **Python 3.11+**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Raniaett/OLV5.git
   cd OLV5
   ```

2. **Environment setup**
   ```powershell
   # Windows (PowerShell)
   Copy-Item .env.example .env
   ```
   ```bash
   # Linux / macOS
   cp .env.example .env
   ```
   *(Default values in `.env.example` are pre-configured for immediate local development. Edit `.env` to customize database credentials, Keycloak passwords, or external data source URLs.)*

---

## Usage

### Start the Full Application (Microservices, AI Worker, Frontend, Databases & Observability)

1. **Build all containers**
   ```bash
   docker compose build
   ```

2. **Run the entire platform in detached mode**
   ```bash
   docker compose up -d
   ```
   *(Or build and start in one command: `docker compose up --build -d`)*

3. **Monitor service startup & health**
   ```bash
   docker compose ps
   ```
   Wait until `keycloak`, `eureka-server`, `api-gateway`, and the business microservices report `healthy` (about 1–2 minutes on first boot).

4. **View real-time logs**
   ```bash
   # API Gateway logs
   docker compose logs -f api-gateway

   # Python AI Worker logs
   docker compose logs -f yield-ml-worker

   # PostgreSQL / PostGIS logs
   docker compose logs -f postgres-farm
   ```

### Access the Application

- **Web App (Frontend):** [http://localhost:3000](http://localhost:3000)
- **API Gateway:** [http://localhost:8080](http://localhost:8080)
- **Keycloak Admin Console:** [http://localhost:8180](http://localhost:8180) (`admin` / `admin_olivesmart`)
- **Python AI Worker Swagger:** [http://localhost:8090/docs](http://localhost:8090/docs)
- **Eureka Dashboard:** [http://localhost:8761](http://localhost:8761)
- **RabbitMQ Management:** [http://localhost:15672](http://localhost:15672) (`olivesmart` / `olivesmart_mq`)
- **MLflow UI:** [http://localhost:5000](http://localhost:5000)
- **MinIO Console:** [http://localhost:9001](http://localhost:9001) (`olivesmart_minio` / `olivesmart_minio_secret`)
- **Grafana:** [http://localhost:3001](http://localhost:3001) (`admin` / `admin_olivesmart`)
- **Prometheus:** [http://localhost:9090](http://localhost:9090)
- **Zipkin Tracing:** [http://localhost:9411](http://localhost:9411)
- **MailHog Inbox:** [http://localhost:8025](http://localhost:8025)

### Pre-configured Keycloak Demo Accounts

Sign in at [http://localhost:3000](http://localhost:3000) with any of the following pre-seeded accounts:

| Username | Password | Role | Access Scope |
|---|---|---|---|
| `farmer1` | `farmer123` | `FARMER` | Scoped to their 2 assigned parcels (`parcel_ids` JWT claim) |
| `agronomist1` | `agro123` | `AGRONOMIST` | Harvest validation, yield forecasts, and campaign scenarios |
| `datascientist1` | `ds123` | `DATA_SCIENTIST` | Dataset exports, ML experiments, and model training |
| `admin1` | `admin123` | `ADMIN` | Full administrative access |

### End-to-End BPMN Verification (P1, P2, P3)

Once all services are healthy, run the automated end-to-end verification script:

```powershell
.\scripts\e2e_demo.ps1
```

This script verifies the complete event-driven chain:
- **P1:** Declares a harvest (`harvest-record-service`), runs kg/ha plausibility checks, validates it as an agronomist, and emits `harvest.validated`.
- **P2:** Requests an asynchronous yield forecast (`202 Accepted`), assembles anti-leakage features (`< forecastDate`), executes Python ML inference with 90% conformal intervals and SHAP explanations, and emits `forecast.completed`.
- **P3:** Generates `PRUDENT`, `MEDIAN`, and `OPTIMISTIC` campaign scenarios, detects a deliberate forecast-vs-actual gap, emits `plan.gap.detected`, and triggers an alert in `notification-service` + MailHog.

### Scientific ML Training Pipeline (`yield-ml-worker`)

Configured data sources in `.env`:
- **FAOSTAT QCL:** `https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip`
- **NASA POWER:** `https://power.larc.nasa.gov/api/temporal/monthly/point`
- **Local Morocco Datasets:** Place any CSV containing `yield_kg_ha` into `data/raw/` to include it automatically.

Run the full Optuna (XGBoost / CatBoost) + PyTorch MLP + ablation + horizon (6m/3m/1m) + bias training pipeline:

```powershell
docker compose exec yield-ml-worker python train_pipeline.py
```

Or trigger it directly from the **ML Experiments** tab in the Web UI.

### Stop the Application

```bash
# Stop containers (keep database volumes)
docker compose down

# Stop containers and wipe all volumes for a fresh start
docker compose down -v
```

---

## Demo Video

[![Watch OliveSmart OLV-5 Live Demo](docs/screenshots/04-yield-forecast-shap-p2.png)](https://github.com/Raniaett/OLV5/blob/main/docs/demo.mp4)

▶️ **[Watch / Download the Live Walkthrough Video (`docs/demo.mp4`)](docs/demo.mp4)**

*(Tip: To render an inline auto-playing player directly inside GitHub's README, click **Edit** on GitHub and drag-and-drop `docs/demo.mp4` into this section.)*

---

## Contributing

We welcome contributions to OliveSmart [OLV-5]! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m "Add amazing feature"`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## Contact

For any questions, feedback, or academic inquiries regarding **OliveSmart [OLV-5] (EMSI Marrakech — 5IIR DDSI G2)**, feel free to reach out to the team:

### Team Members
- **Rania Et-Thami** — [Email](mailto:rania.etthami@example.com) | [LinkedIn](https://www.linkedin.com/)
- **Nassim Lazaar** — [Email](mailto:nassim.lazaar@example.com) | [LinkedIn](https://www.linkedin.com/)
- **Jad Charif Chakiri** | chakirijad3@gmail.com

*(Replace the placeholder email and LinkedIn links above with your real profiles.)*

---

## License

This project is licensed under the MIT License — see the [LICENSE](./LICENSE) file for details.

---

**OliveSmart [OLV-5]** - *Predicting Olive Yields, Empowering Precision Agriculture, Planning the Harvest*
