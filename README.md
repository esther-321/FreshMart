# FreshMart Supermarket Management System

## DevOps Continuous Integration and Continuous Deployment Project

FreshMart is a Supermarket Management System developed to demonstrate the application of DevOps practices, containerization, automated testing, security scanning, continuous integration, and deployment automation.

The project uses a React frontend, Node.js/Express backend, and PostgreSQL database. It also demonstrates deployment using Docker Compose, Jenkins, Minikube, and Helm.

## 1. Project Objectives

- Develop and run a supermarket management application.
- Containerize the application using Docker.
- Automate application builds and tests.
- Integrate Static Application Security Testing (SAST).
- Automate releases using GitHub Actions.
- Automate deployment using Jenkins.
- Deploy the application to Kubernetes using Minikube.
- Package and deploy the application using Helm charts.

## 2. Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| Vite | Frontend development and build tool |
| Node.js | Backend runtime |
| Express.js | Backend API |
| PostgreSQL | Database |
| Docker | Application containerization |
| Docker Compose | Multi-container orchestration |
| Jenkins | CI/CD pipeline automation |
| Jest and Supertest | Automated testing |
| Semgrep | Static Application Security Testing |
| GitHub Actions | Release automation |
| Kubernetes | Container orchestration |
| Minikube | Local Kubernetes cluster |
| Helm | Kubernetes application packaging and deployment |

## 3. Application Features

FreshMart includes the following application modules:

- Dashboard
- Point of Sale (POS)
- Products and Inventory Management
- Suppliers and Orders
- Customer Management
- Sales Reports
- User Authentication
- Branch Management
- Settings

The system supports three supermarket branches:

- Gisozi — FM001
- Kimironko — FM002
- Downtown City — FM003

The application uses Rwandan Francs (RWF) as its currency.

## 4. Project Structure

```text
FreshMart/
├── .github/
│   └── workflows/
├── backend/
│   ├── src/
│   ├── Jenkinsfile
│   └── package.json
├── database/
├── frontend/
│   ├── src/
│   └── package.json
├── helm/
│   └── freshmart/
│       ├── Chart.yaml
│       ├── values.yaml
│       └── templates/
├── k8s/
│   ├── backend-deployment.yaml
│   └── frontend-deployment.yaml
├── docker-compose.yml
└── README.md
```

## 5. DevOps Tasks and Implementation Evidence

### Task 1: Build and Run FreshMart with Docker

Docker is used to containerize the frontend and backend applications.

Evidence:
- Frontend Dockerfile
- Backend Dockerfile
- Docker images and running containers

### Task 2: Orchestrate the Multi-Container Application with Docker Compose

Docker Compose is used to manage the application's services and their communication.

Main configuration:

`docker-compose.yml`

### Task 3: Configure a Declarative Jenkins Pipeline

A declarative Jenkins pipeline automates the application's build process.

Main configuration:

`backend/Jenkinsfile`

### Task 4: Automate Unit and Integration Tests in the Pipeline

Automated tests are integrated into the Jenkins pipeline to verify application functionality and detect errors during the build process.

Testing technologies include Jest and Supertest.

### Task 5: Integrate Static Application Security Testing (SAST)

Semgrep is integrated into the CI/CD pipeline to scan application source code for potential security issues.

The pipeline also generates and archives a JSON security report.

### Task 6: Automate Releases with GitHub Actions

GitHub Actions automates the release workflow when version tags are pushed to the repository.

Workflow directory:

`.github/workflows/`

Release example:

`v1.0.0`

### Task 7: Automate Deployment with Jenkins

Jenkins automates application deployment through the configured pipeline.

The pipeline includes a Docker Compose deployment stage.

### Task 8: Deploy FreshMart to a Local Kubernetes Cluster (Minikube)

FreshMart is deployed to a local Kubernetes cluster using Minikube.

Kubernetes manifests are stored in:

`k8s/`

The application uses backend and frontend deployments and services.

### Task 9: Package and Deploy with Helm Charts

Helm is used to package and deploy FreshMart to Kubernetes.

Chart directory:

`helm/freshmart/`

Important files:

- `Chart.yaml` — chart metadata.
- `values.yaml` — configurable deployment values.
- `templates/backend-deployment.yaml`
- `templates/backend-service.yaml`
- `templates/frontend-deployment.yaml`
- `templates/frontend-service.yaml`

Useful Helm commands:

```powershell
helm lint .\helm\freshmart

helm template freshmart .\helm\freshmart

helm list -n freshmart

helm upgrade --install freshmart .\helm\freshmart --namespace freshmart --create-namespace
```

The backend Kubernetes Secret must exist in the target namespace before deploying the chart.

## 6. Running the Application

### Docker Compose

Ensure Docker Desktop is running and the required environment configuration and database services are available.

From the project root, run:

```powershell
docker compose up -d --build
```

Check running services:

```powershell
docker compose ps
```

### Minikube

Start the local Kubernetes cluster:

```powershell
minikube start
```

Check cluster status:

```powershell
minikube status
```

Check application resources:

```powershell
kubectl get pods,services,deployments -n freshmart
```

### Helm

Validate the chart:

```powershell
helm lint .\helm\freshmart
```

Preview generated Kubernetes resources:

```powershell
helm template freshmart .\helm\freshmart
```

Check the deployed release:

```powershell
helm list -n freshmart
```

## 7. Security

The project includes authentication and session-management mechanisms, CSRF protection, administrator authorization for branch-management operations, and automated source-code security scanning.

Sensitive configuration values, database passwords, session secrets, and access tokens must be stored securely and must not be committed to GitHub.

## 8. Repository

**GitHub Repository:** https://github.com/esther-321/FreshMart

**Release:** v1.0.0

