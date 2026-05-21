#  MedLab — Plateforme de Gestion de Laboratoire Médical

Application distribuée basée sur une architecture microservices développée avec Node.js.

##  Description

MedLab est une plateforme de gestion d'analyses médicales permettant de gérer les patients, les demandes d'analyses (glycémie, NFS, cholestérol) et les résultats avec détection automatique d'alertes médicales via une architecture microservices.

---

## Architecture

```
Client (Browser)
    ↓
API Gateway (REST + GraphQL) — Port 3000
    ↓ gRPC
┌─────────────────────────────────────────┐
│ Patient Service (50051)  → SQLite       │
│ Analyse Service (50052)  → SQLite       │
│ Résultat Service (50053) → RxDB         │
└─────────────────────────────────────────┘
    ↕
Kafka Broker (9092) + Zookeeper (2181)
```

### Services

| Service | Port | Base de données | Rôle |
|---------|------|-----------------|------|
| **Patient Service** | 50051 | SQLite | Gestion CRUD des patients |
| **Analyse Service** | 50052 | SQLite | Gestion des demandes d'analyses + Kafka Producer/Consumer |
| **Résultat Service** | 50053 | RxDB (LokiJS) | Génération automatique des résultats + Kafka Producer/Consumer |
| **API Gateway** | 3000 | - | Point d'entrée REST + GraphQL |

---

## Technologies utilisées

| Technologie | Rôle |
|-------------|------|
| **Node.js** | Runtime de tous les services |
| **gRPC + Protobuf** | Communication interne entre services |
| **REST** | Interface client → API Gateway |
| **GraphQL** | Interface client flexible → API Gateway |
| **Apache Kafka** | Communication asynchrone entre microservices |
| **SQLite (sql.js)** | Base de données SQL (Patient, Analyse) |
| **RxDB + LokiJS** | Base de données NoSQL (Résultat) |
| **Docker Compose** | Déploiement de Kafka et Zookeeper |

---

##  Prérequis

- **Node.js** v20 ou supérieur
- **npm** v8 ou supérieur
- **Docker Desktop** (pour Kafka et Zookeeper)

---

##  Installation

### 1. Cloner le projet

```bash
git clone https://github.com/TON_USERNAME/lab-microservices.git
cd lab-microservices
```

### 2. Installer les dépendances de chaque service

```bash
cd patient-service && npm install && cd ..
cd analyse-service && npm install && cd ..
cd resultat-service && npm install && cd ..
cd api-gateway && npm install && cd ..
```

---

##  Lancement

### Étape 1 — Démarrer Kafka et Zookeeper

```bash
docker-compose up -d
```

Vérifier que les conteneurs sont démarrés :

```bash
docker-compose ps
```

### Étape 2 — Démarrer les microservices

Ouvrir **4 terminaux séparés** et exécuter :

```bash
# Terminal 1 — Patient Service
cd patient-service
npm start

# Terminal 2 — Analyse Service
cd analyse-service
npm start

# Terminal 3 — Résultat Service
cd resultat-service
npm start

# Terminal 4 — API Gateway
cd api-gateway
npm start
```

### Étape 3 — Accéder à l'application

- **Interface Web** : http://localhost:3000
- **API REST** : http://localhost:3000/api
- **GraphQL Playground** : http://localhost:3000/graphql

---

## 🔌 API REST

### Patients

| Méthode | URL | Description |
|---------|-----|-------------|
| `GET` | `/api/patients` | Liste tous les patients |
| `GET` | `/api/patients/:id` | Récupère un patient |
| `POST` | `/api/patients` | Crée un patient |
| `PUT` | `/api/patients/:id` | Modifie un patient |
| `DELETE` | `/api/patients/:id` | Supprime un patient |

**Exemple de création :**

```bash
curl -X POST http://localhost:3000/api/patients \
  -H "Content-Type: application/json" \
  -d '{
    "nom": "Ben Ali",
    "prenom": "Ahmed",
    "dateNaissance": "1985-03-15",
    "email": "ahmed@email.com",
    "telephone": "55123456"
  }'
```

### Analyses

| Méthode | URL | Description |
|---------|-----|-------------|
| `POST` | `/api/analyses` | Crée une demande d'analyse |
| `GET` | `/api/analyses/:id` | Récupère une analyse |
| `GET` | `/api/analyses/patient/:id` | Liste les analyses d'un patient |
| `PUT` | `/api/analyses/:id` | Modifie le statut d'une analyse |

**Exemple de création :**

```bash
curl -X POST http://localhost:3000/api/analyses \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "uuid-du-patient",
    "type": "glycemie",
    "notes": "Patient diabétique, à jeun"
  }'
```

### Résultats

| Méthode | URL | Description |
|---------|-----|-------------|
| `GET` | `/api/resultats/:id` | Récupère un résultat |
| `GET` | `/api/resultats/patient/:id` | Liste les résultats d'un patient |

---

##  GraphQL

Interface GraphQL disponible sur : **http://localhost:3000/graphql**

### Queries disponibles

```graphql
# Liste tous les patients
{
  patients {
    id
    nom
    prenom
    email
    telephone
  }
}

# Un patient par id
{
  patient(id: "uuid-du-patient") {
    nom
    prenom
    dateNaissance
    email
  }
}

# Analyses d'un patient
{
  analysesByPatient(patientId: "uuid-du-patient") {
    id
    type
    statut
    notes
    createdAt
  }
}

# Résultats avec mesures
{
  resultatsByPatient(patientId: "uuid-du-patient") {
    id
    type
    alerte
    interpretation
    mesures {
      nom
      valeur
      unite
      norme
    }
  }
}
```

### Mutations disponibles

```graphql
# Créer un patient
mutation {
  createPatient(
    nom: "Ben Ali"
    prenom: "Ahmed"
    email: "ahmed@email.com"
    telephone: "55123456"
  ) {
    id
    nom
    prenom
  }
}

# Créer une analyse
mutation {
  createAnalyse(
    patientId: "uuid-du-patient"
    type: "glycemie"
    notes: "Patient diabétique"
  ) {
    id
    type
    statut
  }
}
```

---

##  Topics Kafka

| Topic | Producteur | Consommateur | Déclencheur |
|-------|------------|--------------|-------------|
| `analyse.created` | Analyse Service | Résultat Service | Nouvelle demande d'analyse |
| `resultat.saved` | Résultat Service | Analyse Service | Résultat généré et sauvegardé |

### Contenu des messages

**analyse.created**

```json
{
  "id": "uuid",
  "patientId": "uuid",
  "type": "glycemie",
  "statut": "en_attente",
  "notes": "Patient diabétique",
  "createdAt": "2026-01-01T00:00:00Z"
}
```

**resultat.saved**

```json
{
  "analyseId": "uuid",
  "statut": "terminee"
}
```

 **Documentation détaillée** : [docs/kafka.md](docs/kafka.md)

---

##  Bases de données

| Service | Type | Technologie | Tables/Collections |
|---------|------|-------------|-------------------|
| **Patient Service** | SQL | SQLite (sql.js) | `patients` |
| **Analyse Service** | SQL | SQLite (sql.js) | `analyses` |
| **Résultat Service** | NoSQL | RxDB + LokiJS | `resultats` |

---

##  Flux complet d'une analyse

```
1. Client → POST /api/analyses
   ↓
2. API Gateway → gRPC → Analyse Service
   ↓
3. Analyse Service sauvegarde en SQLite (statut: en_attente)
   ↓
4. Analyse Service publie sur Kafka (analyse.created)
   ↓
5. Résultat Service reçoit l'événement
   ↓
6. Résultat Service génère les mesures médicales
   ↓
7. Résultat Service sauvegarde en RxDB
   ↓
8. Résultat Service publie sur Kafka (resultat.saved)
   ↓
9. Analyse Service reçoit et met le statut à "terminee"
   ↓
10. Client → GET /api/resultats/patient/:id → voit les résultats
```

---

##  Interface graphique

Ouvrir le fichier **`index.html`** dans un navigateur après avoir démarré tous les services.

### Fonctionnalités de l'interface

-  Tableau de bord avec statistiques en temps réel
-  Gestion des patients (CRUD complet)
-  Modification des informations patient
-  Demande d'analyses médicales
-  Modification du statut des analyses (En attente, En cours, Terminée)
-  Consultation des résultats avec alertes médicales
-  Recherche et filtrage

---

##  Structure du projet

```
lab-microservices/
├── patient-service/
│   ├── src/
│   │   ├── server.js
│   │   └── db.js
│   ├── data/
│   │   └── patients.db
│   └── package.json
│
├── analyse-service/
│   ├── src/
│   │   ├── server.js
│   │   ├── db.js
│   │   └── kafka/
│   │       ├── producer.js
│   │       └── consumer.js
│   ├── data/
│   │   └── analyses.db
│   └── package.json
│
├── resultat-service/
│   ├── src/
│   │   ├── server.js
│   │   ├── db.js
│   │   └── kafka/
│   │       ├── producer.js
│   │       └── consumer.js
│   └── package.json
│
├── api-gateway/
│   ├── src/
│   │   ├── index.js
│   │   ├── grpc/
│   │   │   └── clients.js
│   │   ├── graphql/
│   │   │   ├── schema.js
│   │   │   └── resolvers.js
│   │   └── rest/
│   │       └── routes.js
│   └── package.json
│
├── proto/
│   ├── patient.proto
│   ├── analyse.proto
│   └── resultat.proto
│
├── docs/
│   └── kafka.md
│
├── index.html
├── docker-compose.yml
└── README.md
```

---

##  Dépannage

### Kafka ne démarre pas

```bash
docker-compose down -v
docker-compose up -d
```

### Port déjà utilisé

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :3000
kill -9 <PID>
```

### Erreur de connexion gRPC

Vérifier que tous les services sont démarrés dans l'ordre :
1. Patient Service
2. Analyse Service  
3. Résultat Service
4. API Gateway

---

##  Auteurs

- [Nom Prénom 1]
- [Nom Prénom 2]

---

##  Licence

Ce projet est un exemple éducatif pour démontrer une architecture microservices.
