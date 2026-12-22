# OliveSmart [OLV-5] — Prévision du Rendement des Oliveraies

**EMSI Marrakech — 5IIR DDSI G2 (2026–2027)**  
**Équipe :** Rania Et-Thami • Nassim Lazaar • Jad Charif Chakiri  
**Sujet 2.3 — [OLV-5] Prévision du rendement des oliveraies**

Plateforme microservices **Java / Spring Boot 3.4** + **Python IA (FastAPI / XGBoost / CatBoost / PyTorch / SHAP / MLflow)** + **Next.js / Leaflet** avec **Database-per-Service** (PostgreSQL + PostGIS), sécurité **Keycloak OAuth2/OIDC** (contrôle d'accès par parcelle), messagerie asynchrone **RabbitMQ** (`olive.events` + DLQ), stockage **MinIO**, et observabilité **Prometheus + Grafana + Zipkin**.

---

## 1. Architecture & Ports

| Service | Rôle | Port | URL / Console |
|---|---|---|---|
| **frontend** | App Web Next.js + Carte Leaflet + Dashboards | `3000` | http://localhost:3000 |
| **api-gateway** | Spring Cloud Gateway (JWT, Rate Limit Redis, Routage) | `8080` | http://localhost:8080 |
| **eureka-server** | Service Discovery | `8761` | http://localhost:8761 |
| **config-server** | Configuration centralisée (`config-repo/`) | `8888` | http://localhost:8888 |
| **keycloak** (`identity-service`) | OAuth2/OIDC Realm `OliveSmart` (`keycloak_db`) | `8180` | http://localhost:8180 |
| **farm-service** | Exploitations, parcelles PostGIS, arbres (`farm_db`) | `8081` | `/api/farms`, `/api/parcels` |
| **harvest-record-service** | Déclaration, plausibilité kg/ha, validation (`harvest_db`) | `8082` | `/api/harvests` |
| **yield-feature-service** | Features anti-fuite NASA POWER/S2/WaPOR (`feature_db`) | `8083` | `/api/feature-sets` |
| **yield-forecast-service** | Orchestration ML async `202`, intervalles + SHAP (`forecast_db`) | `8084` | `/api/yield-forecasts` |
| **harvest-planning-service** | Scénarios prudent/médian/optimiste, écarts (`planning_db`) | `8085` | `/api/scenarios`, `/api/plans/{campaign}` |
| **notification-service** | Alertes idempotentes + Mail (`notif_db`) | `8086` | `/api/notifications` |
| **yield-ml-worker** | Worker IA Python FastAPI + RabbitMQ + SHAP | `8090` | http://localhost:8090/docs |
| **RabbitMQ** | Exchange `olive.events` + DLQ `olive.dlq` | `5672` / `15672` | http://localhost:15672 (`olivesmart` / `olivesmart_mq`) |
| **MinIO** | Stockage S3 artefacts & prévisions | `9000` / `9001` | http://localhost:9001 (`olivesmart_minio` / `olivesmart_minio_secret`) |
| **MLflow** | Registre des modèles & expérimentations | `5000` | http://localhost:5000 |
| **Prometheus** | Collecte métriques Actuator + ML worker | `9090` | http://localhost:9090 |
| **Grafana** | Tableaux de bord pré-provisionnés | `3001` | http://localhost:3001 (`admin` / `admin_olivesmart`) |
| **Zipkin** | Traces distribuées OpenTelemetry (`traceId`) | `9411` | http://localhost:9411 |
| **MailHog** | Boîte mail locale pour `notification-service` | `1025` / `8025` | http://localhost:8025 |

---

## 2. Démarrage Rapide (Windows / Docker Desktop)

1. Ouvrez **Docker Desktop** et attendez que le moteur soit en statut **Running**.
2. Copiez `.env.example` vers `.env` (déjà créé par défaut pour le développement local).
3. Lancez l'ensemble de la plateforme :
   ```powershell
   docker compose up --build -d
   ```
4. Suivez la santé des services :
   ```powershell
   docker compose ps
   ```
5. Ouvrez **http://localhost:3000** et connectez-vous avec un des comptes Keycloak pré-configurés :

| Compte | Mot de passe | Rôle | Périmètre |
|---|---|---|---|
| `farmer1` | `farmer123` | `FARMER` | Accès limité à ses 2 parcelles (`parcel_ids` dans le JWT) |
| `agronomist1` | `agro123` | `AGRONOMIST` | Validation récoltes, prévisions, scénarios |
| `datascientist1` | `ds123` | `DATA_SCIENTIST` | Export datasets, expérimentations ML, entraînement |
| `admin1` | `admin123` | `ADMIN` | Accès complet |

---

## 3. Vérification End-to-End (Processus BPMN P1, P2, P3)

Une fois les conteneurs démarrés, lancez le script automatisé :
```powershell
.\scripts\e2e_demo.ps1
```

Il exécute automatiquement :
- **P1 :** Déclaration d'une récolte (vérification parcelle + contrôle plausibilité kg/ha) et validation agronomique → publication `harvest.validated`
- **P2 :** Demande de prévision asynchrone (`202 Accepted`) → assemblage anti-fuite (`< forecastDate`) → inférence Python ML + intervalle conforme 90% + explications SHAP → `forecast.completed`
- **P3 :** Génération des scénarios `PRUDENT`, `MEDIAN`, `OPTIMISTIC` + estimation main-d'œuvre & logistique + détection d'écart → `plan.gap.detected` + alerte dans `notification-service`

---

## 4. Protocole Scientifique ML (`yield-ml-worker`)

Sources configurées dans `.env` :
- **FAOSTAT QCL :** `https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip`
- **NASA POWER :** `https://power.larc.nasa.gov/api/temporal/monthly/point`
- **Collecte Maroc locale :** déposez tout fichier CSV contenant `yield_kg_ha` dans `data/raw/` pour l'utiliser automatiquement.

Pour lancer l'entraînement complet (Optuna XGBoost/CatBoost + PyTorch MLP + étude d'ablation + comparaison 6m/3m/1m + biais par région/variété/irrigation + MLflow) :
```powershell
docker compose exec yield-ml-worker python train_pipeline.py
```
Ou cliquez sur **« Lancer Optuna + MLP »** dans l'onglet **Expérimentations ML** de l'interface Web.

---

## 5. Aperçu de la Plateforme (Captures d'écran en production)

### Authentification OAuth2 / OIDC (Keycloak — Realm `OliveSmart`)
![Authentification Keycloak](docs/screenshots/01-keycloak-login.jpg)

### Cartographie PostGIS & Référentiel des Parcelles (`farm-service`)
![Carte PostGIS des Parcelles Oléicoles](docs/screenshots/02-parcel-map-postgis.jpg)

### Processus P1 — Déclaration & Validation des Récoltes (`harvest-record-service`)
![Déclaration et validation des récoltes](docs/screenshots/03-harvest-records-p1.jpg)

### Processus P2 — Prévision Asynchrone, Intervalle Conforme 90% & Explicabilité SHAP (`yield-forecast-service` + `yield-ml-worker`)
![Prévision de rendement et variables SHAP](docs/screenshots/04-yield-forecast-shap-p2.png)

### Processus P3 — Scénarios de Récolte, Logistique & Biais Régional (`harvest-planning-service`)
![Planification et suivi prévision vs réalisé](docs/screenshots/05-harvest-planning-p3.png)

### Protocole Scientifique ML — Comparaison de Modèles, Horizons 6m/3m/1m, Étude d'Ablation & Biais (`yield-ml-worker`)
![Comparaison des modèles ML](docs/screenshots/06-ml-experiments-models.jpg)

![Horizons anti-fuite, étude d'ablation et analyse des biais](docs/screenshots/07-ml-ablation-horizons-bias.jpg)

### Centre d'Alertes Idempotent (`notification-service` + RabbitMQ `olive.events`)
![Centre d'alertes FORECAST_READY et PLAN_GAP](docs/screenshots/08-notifications-alerts.png)

