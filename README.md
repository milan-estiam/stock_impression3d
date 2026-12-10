# Stock 3D

Application mobile de gestion de stock pour des pièces imprimées en 3D.
Chaque référence est rangée dans une boîte à chaussures, sur un emplacement d'étagère du garage, et identifiée par une étiquette QR code.

## Fonctionnalités

- **Créer une référence** avec un nom, une description, un stock initial, une photo et un emplacement libre. Le backend génère un code unique et le QR code à coller sur la boîte.
- **Scanner une étiquette** pour ouvrir directement la page du produit.
- **Page produit** : photo, emplacement dans le garage, stock actuel, ajout ou retrait de stock, QR code.
- **Supprimer une référence**, ce qui libère son emplacement.
- **Gérer les emplacements** (étagère / niveau / position) et voir lesquels sont libres ou occupés.

## Stack

| Partie | Technologies |
|---|---|
| Mobile | Expo SDK 58, React Native, Expo Router, expo-camera, expo-image-picker |
| Backend | Java 17, Spring Boot 4, Spring Data JPA, ZXing (QR codes) |
| Base de données | PostgreSQL (Docker) |

```
stock3d/
├── backend/   API REST Spring Boot
└── mobile/    App Expo
```

## Modèle de données

```
EMPLACEMENT (id_emplacement, etagere, niveau, position)
REFERENCE (id_reference, code, nom, description, photo, stock, date_creation, #id_emplacement)
MOUVEMENT_STOCK (id_mouvement, quantite, date_mouvement, #id_reference)
```

- Une référence occupe un seul emplacement, et un emplacement accueille au plus une référence. Un emplacement sans référence est **libre**.
- Chaque ajout ou retrait est enregistré dans `MOUVEMENT_STOCK` : quantité positive pour un ajout, négative pour un retrait. Le backend met à jour `stock` et refuse tout retrait qui ferait passer le stock sous zéro.
- Supprimer une référence supprime aussi ses mouvements et sa photo.

## Lancer le projet

### Prérequis

- Docker Desktop
- JDK 17
- Node.js
- L'app **Expo Go** sur le téléphone, connecté au même Wi-Fi que le PC

### 1. Backend

```bash
cd backend
docker compose up -d       # PostgreSQL sur le port 5432
./mvnw spring-boot:run     # API sur http://localhost:8080
```

Tu peux aussi l'ouvrir dans IntelliJ (JDK 17) et lancer `Stock3dApplication`.

> La base est recréée à chaque démarrage et remplie par `data-init.sql` : 24 emplacements (A et B, 3 niveaux, 4 positions) et 2 références de démo.
> Pour conserver les données, mettre `ddl-auto: update` et `sql.init.mode: never` dans `application.yaml`.

### 2. Mobile

1. Dans `mobile/src/lib/api.ts`, remplacer l'IP de la constante `API` par celle du PC qui fait tourner le backend (`ipconfig` sous Windows).
2. Puis :

```bash
cd mobile
npm install
npx expo start
```

3. Scanner le QR code affiché dans le terminal avec l'appareil photo de l'iPhone.

## API

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/emplacement/all` | Liste des emplacements |
| GET | `/emplacement/libres` | Emplacements libres |
| POST | `/emplacement` | Créer un emplacement : `{ "etagere": "C", "niveau": 1, "position": 1 }` |
| DELETE | `/emplacement/{id}` | Supprimer un emplacement (refusé s'il est occupé) |
| GET | `/reference/all` | Liste des références |
| GET | `/reference/{id}` | Détail d'une référence |
| GET | `/reference/code/{code}` | Recherche par code (après un scan) |
| POST | `/reference` | Créer une référence : `{ "nom": "...", "description": "...", "stock": 5, "emplacement": { "id": 3 } }` |
| DELETE | `/reference/{id}` | Supprimer une référence |
| POST | `/reference/{id}/mouvement` | Ajouter / retirer du stock : `{ "quantite": 5 }` ou `{ "quantite": -2 }` |
| GET | `/reference/{id}/qrcode` | QR code PNG |
| POST | `/reference/{id}/photo` | Envoyer une photo (multipart, champ `photo`, 10 Mo max) |
| GET | `/reference/{id}/photo` | Récupérer la photo |

En cas d'erreur, l'API renvoie un JSON avec un champ `message` lisible.
