# Stayz — Plateforme de Réservation d’Hébergements

**Stayz** est une application web full-stack de location et de réservation d’hébergements de vacances (inspirée d’Airbnb), permettant aux voyageurs de rechercher et réserver des logements, aux hôtes vérifiés de gérer leurs biens et disponibilités, et aux administrateurs de modérer la plateforme en toute sécurité.

---

## Stack Technique

### Backend (`stayz-backend`)
- **Langage & Framework :** Java 21, Spring Boot 4.1.1
- **Sécurité :** Spring Security + JWT (`jjwt` 0.12.6) + BCrypt
- **Persistance :** Spring Data JPA / Hibernate + MySQL (`mysql-connector-j`)
- **Validation :** Jakarta Validation (`spring-boot-starter-validation`)
- **Paiements :** Stripe Java SDK (`26.1.0`) avec mode simulé automatique si aucune clé Stripe réelle n’est fournie
- **Emails :** Spring Mail (SMTP Gmail pour codes de vérification OTP et réinitialisation de mot de passe)
- **Tests :** JUnit 5 & Mockito

### Frontend (`stayz-frontend`)
- **Framework :** Next.js 16 (`App Router`), React 19, TypeScript 5
- **Style & UI :** Tailwind CSS v4, Lucide React, Sonner (toasts)
- **Gestion d’état & requêtes :** TanStack React Query v5, Zustand v5, Axios
- **Formulaires & validation :** React Hook Form + Zod
- **Cartographie :** Leaflet / React-Leaflet
- **Facturation PDF :** `jspdf`

---

## Structure du Projet

```text
stayz/
├── stayz-backend/          # API REST Spring Boot (port 8888)
│   ├── src/main/java/com/stayz/
│   │   ├── config/         # Sécurité, CORS, ressources statiques, seed automatique
│   │   ├── controller/     # 16 contrôleurs REST (/api/**)
│   │   ├── dto/            # Objets de requête et de réponse
│   │   ├── entity/         # 16 entités JPA mappées sur MySQL
│   │   ├── enums/          # Rôles, statuts de réservation, paiement, modération...
│   │   ├── exception/      # Gestion globale des erreurs REST
│   │   ├── repository/     # Repositories Spring Data JPA
│   │   ├── security/       # Filtre JWT et SecurityUser
│   │   └── service/        # Logique métier
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   ├── application-secrets.properties.example  # Modèle de configuration locale (MySQL, SMTP, Stripe)
│   │   └── db/seed.sql     # Jeu de données initial exécuté au premier démarrage
│   └── src/test/java/com/stayz/service/   # Suites de tests unitaires
└── stayz-frontend/         # Application Next.js (port 3000)
    ├── app/
    │   ├── (auth)/         # Connexion, inscription + OTP, mot de passe oublié
    │   ├── (main)/         # Accueil, recherche, logement, réservations, hôte, profil, favoris
    │   └── (admin)/        # Tableau de bord admin, utilisateurs, demandes hôtes, signalements, équipements
    ├── components/         # Composants UI, paiement Stripe, facture PDF, carte, modales
    ├── hooks/              # Hooks personnalisés (useAuth, etc.)
    ├── lib/api/            # Clients API Axios
    ├── store/              # Store Zustand (authentification)
    └── types/              # Types TypeScript
```

---

## Prérequis & Installation

### 0. Cloner le Dépôt
```bash
git clone https://github.com/ami-ne001/stayz.git
cd stayz
```

### 1. Prérequis
- **Java JDK 21**
- **Node.js 20+** et **npm**
- **MySQL 8+** (par exemple via XAMPP ou MySQL Server local sur le port `3306`)

### 2. Base de données MySQL
Assurez-vous que le serveur MySQL est démarré sur `localhost:3306`.
Par défaut dans `stayz-backend/src/main/resources/application.properties` :
- **URL :** `jdbc:mysql://localhost:3306/stayz?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC`
- **Utilisateur :** `root`
- **Mot de passe :** *(vide)*
- La base `stayz` est créée automatiquement au premier lancement et les tables sont générées/mises à jour automatiquement par Hibernate (`spring.jpa.hibernate.ddl-auto=update`).

### 3. Configuration Locale & Clés Secrètes (`application-secrets.properties`)
Un fichier modèle prêt à l’emploi est fourni dans [`stayz-backend/src/main/resources/application-secrets.properties.example`](stayz-backend/src/main/resources/application-secrets.properties.example).

1. Copiez ce fichier vers `stayz-backend/src/main/resources/application-secrets.properties` *(ignoré par Git et chargé automatiquement par Spring Boot)* :
   ```powershell
   Copy-Item stayz-backend/src/main/resources/application-secrets.properties.example stayz-backend/src/main/resources/application-secrets.properties
   ```
2. Remplissez d’abord la section **Nécessaire**, puis (si besoin) la section **Optionnelle** :
   - **Nécessaire :**
     - `spring.datasource.username` / `spring.datasource.password` *(et `spring.datasource.url` si MySQL n’écoute pas sur `localhost:3306`)* — indispensable uniquement si votre serveur MySQL n’utilise pas `root` avec mot de passe vide.
   - **Optionnel :** *(l’application fonctionne localement sans ces clés)*
     - `spring.mail.username` / `spring.mail.password` : identifiants SMTP Gmail *(sinon, les codes OTP et liens de réinitialisation s’affichent directement dans la console du backend)*.
     - `stripe.secret.key` / `stripe.publishable.key` : clés test Stripe *(sinon, les paiements passent automatiquement en mode carte simulée)*.
     - `jwt.secret` : clé secrète JWT *(une clé de développement est déjà configurée par défaut)*.
   - **Frontend :** aucune variable obligatoire (`NEXT_PUBLIC_API_BASE_URL` vaut `http://localhost:8888/api` par défaut).

---

## Lancer l’Application (avec Initialisation Automatique de la Base de Données)

Au premier démarrage du backend sur un serveur MySQL actif, l’application crée automatiquement la base `stayz`, génère les tables via Hibernate (`ddl-auto=update`), puis exécute le script [`stayz-backend/src/main/resources/db/seed.sql`](stayz-backend/src/main/resources/db/seed.sql) via `DatabaseSeeder` **dès que la base est vide** (utilisateurs, annonces, photos, équipements, disponibilités, réservations, paiements, avis, coupons, favoris, notifications et signalements). Aux redémarrages suivants, les données existantes sont conservées sans réinsertion.

### 1. Préparer et Démarrer le Backend (port `8888`)
1. Démarrez **MySQL** sur `localhost:3306` (XAMPP ou MySQL Server).
2. Si votre MySQL a un mot de passe différent de `""` (ou un autre utilisateur), renseignez-le dans `stayz-backend/src/main/resources/application-secrets.properties` (copié depuis `application-secrets.properties.example`).
3. Lancez le serveur Spring Boot :
```powershell
cd stayz-backend
.\mvnw.cmd spring-boot:run
```
L’API est accessible sur `http://localhost:8888/api` et les fichiers uploadés sur `http://localhost:8888/uploads/**`.

> *(Optionnel)* Si vous souhaitez réinitialiser manuellement la base ultérieurement, videz/supprimez la base `stayz` puis relancez le backend (ou exécutez directement `stayz-backend/src/main/resources/db/seed.sql` sur une base vide).

### 2. Démarrer le Frontend (port `3000`)
Dans un second terminal :
```powershell
cd stayz-frontend
npm install
npm run dev
```
L’interface web est accessible sur `http://localhost:3000`.

### Comptes de Démonstration Pré-chargés (`Password123!` pour tous)
- **Administrateur :** `admin@stayz.com`
- **Hôtes :** `amine@gmail.com`, `mohamed@gmail.com`, `sophia@stayz.com`
- **Voyageurs :** `ayman@gmail.com`, `assel@gmail.com`, `karim@gmail.com` *(demande hôte en attente)*, `salma@gmail.com` *(demande hôte refusée)*

### 3. Lancer les Tests & Vérifications
- **Tests unitaires Backend (JUnit 5 + Mockito, sans besoin de MySQL) :**
  ```powershell
  cd stayz-backend
  .\mvnw.cmd test "-Dtest=*ServiceTest"
  ```
  Suites incluses : `BookingServiceTest`, `CompensationCouponServiceTest`, `AdminServiceTest`, `HostApplicationServiceTest`, `AuthServiceTest`.
- **Vérification complète (incluant `@SpringBootTest`, nécessite MySQL démarré) :**
  ```powershell
  cd stayz-backend
  .\mvnw.cmd test
  ```
- **Vérification TypeScript Frontend :**
  ```powershell
  cd stayz-frontend
  npx tsc --noEmit
  ```

---

## Fonctionnalités Complètes

### 1. Authentification, Profils & Sécurité
- **Inscription & Vérification par e-mail (`/register`) :** validation de robustesse du mot de passe (min. 8 caractères avec lettres et chiffres) et confirmation par code OTP à 6 chiffres valable 15 minutes (avec renvoi de code).
- **Connexion & Récupération (`/login`, `/forgot-password`, `/reset-password`) :** authentification stateless via JWT et réinitialisation du mot de passe par jeton temporaire.
- **Gestion du profil (`/profile`, `/users/[id]`, `/settings`) :** édition de la biographie, localisation, profession, langues parlées, photo de avatar, téléphone et mot de passe.

### 2. Devenir Hôte (Vérification d’identité & Validation Admin)
- **Soumission de la demande (`/settings`, modal dédié) :**
  - Un voyageur ne devient pas hôte en un simple clic : il doit sélectionner un type de pièce d’identité (`NATIONAL_ID`, `PASSPORT`, `DRIVERS_LICENSE`, `RESIDENCE_PERMIT`), téléverser un justificatif (image ou PDF jusqu’à 10 Mo) et accepter les **Conditions Générales d’Hôte**.
  - Une notification confirme la soumission, le bouton **Become a Host** devient non cliquable tant que la demande est `PENDING`, et l’utilisateur retourne normalement à l’accueil.
- **Validation ou Refus par l’Administrateur (`/admin/host-applications`) :**
  - L’administrateur consulte les informations du demandeur, prévisualise le document joint (image ou **PDF intégré directement**) et choisit de **Valider** (promotion automatique au rôle `HOST` + notification) ou de **Refuser** avec un motif précis (notification avec la cause + possibilité de soumettre une nouvelle demande).

### 3. Recherche, Carte Interactive & Favoris
- **Recherche multicritères (`/`, `/search`) :** filtre par ville, dates de séjour, nombre de voyageurs (adultes, enfants, nourrissons, animaux), fourchette de prix, type de bien (`APARTMENT`, `HOUSE`, `VILLA`, `STUDIO`), type d’espace, équipements, réservation instantanée (`Instant Book`), animaux autorisés et tri (`rating`, prix croissant/décroissant, capacité, récents).
- **Vue Carte Interactive :** visualisation géographique des logements et de leurs tarifs via Leaflet.
- **Listes d’envies (`/wishlists`, `/wishlists/[id]`) :** création de wishlists personnalisées et ajout/retrait de logements favoris.

### 4. Gestion des Hébergements & Disponibilités (Hôte)
- **Tableau de bord Hôte (`/host/dashboard`) :** vue d’ensemble des logements, réservations et revenus.
- **Création & Édition (`/host/new`, `/host/[id]/edit`) :** gestion complète des annonces (adresse, géolocalisation, capacité, équipements, téléversement multi-photos avec ordre d’affichage, préavis minimum, durée min/max de séjour, politique d’annulation `FLEXIBLE`/`MODERATE`/`STRICT`, option non remboursable à `-10%`, publication/brouillon).
- **Calendrier des disponibilités (`/host/[id]/availability`) :** gestion des périodes ouvertes (`OPEN`) ou bloquées (`BLOCKED`).

### 5. Réservations, Paiement Stripe & Factures PDF
- **Deux modes de réservation (`/accommodations/[id]`) :**
  - *Instant Book* : paiement immédiat et confirmation automatique (`CONFIRMED`).
  - *Sur demande* : création en statut `PENDING`, validation ou refus par l’hôte (`/host/[id]/bookings`), puis paiement par le voyageur.
- **Calcul financier & Politiques d’annulation :**
  - Option tarif non remboursable (`-10%`) si activée par l’hôte.
  - Commission standard : **10 %** frais de plateforme (`platformFee`) et **90 %** reversés à l’hôte (`hostPayout`).
  - Remboursements calculés automatiquement selon `FLEXIBLE`, `MODERATE`, `STRICT` (ou 100 % si annulé par l’hôte ou encore `PENDING`).
- **Paiement Stripe & Facture PDF (`/bookings`) :**
  - Paiement sécurisé par carte (`PaymentModal`).
  - Page **My Trips** triée du plus récent au plus ancien dans l’onglet *All Trips*.
  - Génération et téléchargement d’une facture officielle au format PDF (`Invoice-INV-YYYY-XXXXXX.pdf` via `jsPDF`).

### 6. Avis Bidirectionnels & Notifications en Temps Réel
- **Avis croisés :** les voyageurs évaluent et commentent leurs séjours terminés sur la fiche logement ; les hôtes peuvent également noter les voyageurs (visible sur le profil public du voyageur).
- **Centre de notifications :** cloche de notifications avec compteur non lu, marquage lu/tout lire et liens directs vers les réservations, demandes hôte ou tableaux de bord.

### 7. Signalements, Modération Admin & Réaffectation avec Remise de 10 %
- **Signalements (`/admin/reports`) :** tout utilisateur peut signaler un logement (`ACCOMMODATION`), un avis (`REVIEW`) ou un profil utilisateur (`USER_PROFILE`).
- **Suspension / Archivage d’un logement par l’Admin :**
  - L’administrateur sélectionne ou saisit une **cause d’archivage** précise.
  - Le logement passe en statut `SUSPENDED` et disparaît immédiatement des recherches publiques.
  - Toutes les réservations actives/à venir sur ce logement sont automatiquement **annulées** (`CANCELLED`) avec un **remboursement intégral de 100 %** (en base et via Stripe).
  - Chaque voyageur concerné voit directement la **cause d’annulation** sous le nom de l’hôte dans **My Trips (`/bookings`)** et reçoit une notification détaillée.
- **Suggestions d’alternatives & Coupon d’excuse de 10 % :**
  - Stayz génère automatiquement un **coupon unique de -10 % (`SORRY-XXXXXX`)** valable 60 jours pour chaque voyageur affecté.
  - Dans **My Trips**, le système propose automatiquement jusqu’à **3 logements alternatifs disponibles dans la même ville et aux mêmes dates** (excluant l’hôte suspendu) avec le prix barré et le prix après remise de 10 %.
  - S’il n’existe aucune disponibilité correspondante dans la ville/aux dates initiales, le voyageur conserve son coupon à usage unique pour toute autre recherche (`/search?coupon=...`).
  - **Règle financière :** la remise de 10 % est entièrement absorbée par la commission plateforme de Stayz (`platformFee` réduite d’autant), garantissant au nouvel hôte **100 % de son revenu normal (90 %)**.
- **Gestion globale Admin (`/admin`, `/admin/users`, `/admin/amenities`) :** statistiques globales, gestion des comptes utilisateurs (activation, suspension, archivage) et gestion du catalogue d’équipements.

---

## Base de Données (`stayz` — MySQL)

La base MySQL `stayz` est modélisée via **16 entités JPA** (plus une table d’association `accommodation_amenity`).

### Schéma Relationnel (Mermaid)

```mermaid
erDiagram
    users ||--o{ accommodations : "hosts (host_id)"
    users ||--o{ bookings : "books (guest_id)"
    users ||--o{ wishlists : "owns (user_id)"
    users ||--o{ notifications : "receives (user_id)"
    users ||--o{ reports : "submits (reporter_id)"
    users ||--o{ host_applications : "applies (user_id)"
    users ||--o{ compensation_coupons : "receives (guest_id)"
    users ||--o{ email_verification_codes : "verifies (user_id)"
    users ||--o{ password_reset_tokens : "resets (user_id)"

    accommodations ||--o{ photos : "has"
    accommodations ||--o{ availabilities : "defines"
    accommodations ||--o{ bookings : "receives"
    accommodations }o--o{ amenities : "accommodation_amenity"

    bookings ||--o| payments : "paid_by (unique)"
    bookings ||--o| reviews : "reviewed_in (unique)"
    bookings ||--o| compensation_coupons : "source_booking_id"

    wishlists ||--o{ wishlist_items : "contains"
    accommodations ||--o{ wishlist_items : "saved_in"
```

### Détail des Tables

| Table | Rôle principal | Champs clés & Relations |
| :--- | :--- | :--- |
| `users` | Utilisateurs (`GUEST`, `HOST`, `ADMIN`) | `id`, `firstName`, `lastName`, `email` (unique), `password`, `phone`, `avatarUrl`, `bio`, `location`, `occupation`, `languages`, `identityDocumentUrl`, `idDocumentType`, `termsAccepted`, `termsAcceptedAt`, `role`, `accountStatus` (`PENDING_VERIFICATION`, `ACTIVE`, `SUSPENDED`, `ARCHIVED`), `registrationDate` |
| `host_applications` | Demandes pour devenir hôte | `id`, `user_id` (FK → `users`), `identityDocumentUrl`, `documentType`, `acceptTerms`, `status` (`PENDING`, `APPROVED`, `REJECTED`), `rejectionReason`, `creationDate`, `reviewedAt`, `reviewed_by_id` (FK → `users`) |
| `email_verification_codes` | Codes OTP de validation d’e-mail | `id`, `user_id` (FK → `users`), `email`, `code` (6 chiffres), `expiryDate`, `used` |
| `password_reset_tokens` | Jetons de réinitialisation de mot de passe | `id`, `user_id` (FK → `users`), `token` (unique), `expiryDate`, `used` |
| `accommodations` | Annonces d’hébergements | `id`, `host_id` (FK → `users`), `title`, `description`, `propertyType`, `spaceType`, `address`, `city`, `postalCode`, `country`, `latitude`, `longitude`, `maxCapacity`, `bedrooms`, `beds`, `bathrooms`, `pricePerNight`, `availabilityWindow`, `advanceNoticeDays`, `instantBook`, `petsAllowed`, `smokingAllowed`, `eventsAllowed`, `checkInTime`, `checkOutTime`, `cancellationPolicy`, `nonRefundableOptionEnabled`, `minNights`, `maxNights`, `publicationStatus` (`DRAFT`, `PUBLISHED`, `SUSPENDED`), `creationDate` |
| `photos` | Photos des hébergements | `id`, `accommodation_id` (FK → `accommodations`), `url`, `displayOrder` |
| `amenities` | Catalogue des équipements | `id`, `name` (unique), `icon` *(associé via `accommodation_amenity`)* |
| `availabilities` | Plages d’ouverture ou de blocage | `id`, `accommodation_id` (FK → `accommodations`), `startDate`, `endDate`, `type` (`OPEN`, `BLOCKED`) |
| `bookings` | Réservations des voyageurs | `id`, `accommodation_id` (FK → `accommodations`), `guest_id` (FK → `users`), `checkInDate`, `checkOutDate`, `numberOfGuests`, `adults`, `children`, `infants`, `pets`, `totalPrice`, `platformFee`, `hostPayout`, `discountAmount`, `couponCode`, `nonRefundable`, `cancellationPolicy`, `refundAmount`, `cancellationReason`, `status` (`PENDING`, `CONFIRMED`, `REJECTED`, `CANCELLED`, `COMPLETED`, `EXPIRED`), `creationDate` |
| `payments` | Transactions Stripe & facturation | `id`, `booking_id` (FK unique → `bookings`), `amount`, `currency`, `paymentMethod`, `paymentStatus` (`PENDING`, `VALIDATED`, `FAILED`, `REFUNDED`), `stripePaymentIntentId`, `cardLast4`, `transactionDate` |
| `compensation_coupons` | Coupons d’excuse `-10%` | `id`, `code` (unique), `guest_id` (FK → `users`), `source_booking_id` (FK → `bookings`), `used_booking_id` (FK → `bookings`), `discountPercent` (10), `originalCity`, `originalCheckInDate`, `originalCheckOutDate`, `reason`, `status` (`ACTIVE`, `USED`, `EXPIRED`), `creationDate`, `expiresAt`, `usedAt` |
| `reviews` | Avis bidirectionnels voyageur ↔ hôte | `id`, `booking_id` (FK unique → `bookings`), `rating`, `comment`, `guestRating`, `guestComment`, `creationDate` |
| `wishlists` | Listes de favoris des utilisateurs | `id`, `user_id` (FK → `users`), `name` *(contrainte unique `user_id, name`)*, `creationDate` |
| `wishlist_items` | Logements enregistrés dans une wishlist | `id`, `wishlist_id` (FK → `wishlists`), `accommodation_id` (FK → `accommodations`) *(contrainte unique `wishlist_id, accommodation_id`)*, `creationDate` |
| `notifications` | Alertes et notifications in-app | `id`, `user_id` (FK → `users`), `type` (`NotificationType`), `message`, `link`, `isRead`, `creationDate` |
| `reports` | Signalements de modération | `id`, `reporter_id` (FK → `users`), `targetType` (`ACCOMMODATION`, `REVIEW`, `USER_PROFILE`), `targetId`, `reason`, `status` (`OPEN`, `RESOLVED`, `DISMISSED`), `creationDate` |
