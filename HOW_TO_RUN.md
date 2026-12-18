# Comment lancer l'application Stayz

## Prérequis
- **Java JDK 21**
- **Node.js 20+** et **npm**
- **MySQL 8+** démarré en local sur `localhost:3306` (ex. XAMPP ou MySQL Server)

---

## Étape 1 — Cloner le dépôt
```bash
git clone https://github.com/ami-ne001/stayz.git
cd stayz
```

---

## Étape 2 — Configurer les identifiants MySQL *(si nécessaire)*
Par défaut, le backend se connecte à MySQL avec l'utilisateur `root` et un **mot de passe vide**.
- Si votre serveur MySQL utilise `root` sans mot de passe, passez directement à l'**Étape 3**.
- Sinon, copiez le fichier modèle et renseignez vos identifiants MySQL dans la section **NECESSARY** :

  **Windows (PowerShell) :**
  ```powershell
  Copy-Item stayz-backend/src/main/resources/application-secrets.properties.example stayz-backend/src/main/resources/application-secrets.properties
  ```
  **macOS / Linux :**
  ```bash
  cp stayz-backend/src/main/resources/application-secrets.properties.example stayz-backend/src/main/resources/application-secrets.properties
  ```
  Ouvrez `stayz-backend/src/main/resources/application-secrets.properties` et modifiez `spring.datasource.username` et `spring.datasource.password` *(laissez les clés optionnelles Gmail SMTP et Stripe commentées sauf si vous souhaitez activer l'envoi réel d'e-mails ou Stripe)*.

---

## Étape 3 — Démarrer MySQL
Assurez-vous que MySQL est lancé sur `localhost:3306`. Vous n'avez **pas** besoin de créer la base de données ni d'exécuter de script SQL manuellement :
- Au premier démarrage, le backend crée automatiquement la base `stayz`, génère toutes les tables et insère le jeu de données initial depuis `stayz-backend/src/main/resources/db/seed.sql`.

---

## Étape 4 — Démarrer le Backend (`http://localhost:8888`)
Ouvrez un terminal à la racine du projet :

**Windows (PowerShell) :**
```powershell
cd stayz-backend
.\mvnw.cmd spring-boot:run
```

**macOS / Linux :**
```bash
cd stayz-backend
./mvnw spring-boot:run
```

Attendez que Spring Boot démarre et affiche dans les logs que la base de données a été initialisée.

---

## Étape 5 — Démarrer le Frontend (`http://localhost:3000`)
Ouvrez un second terminal à la racine du projet :
```bash
cd stayz-frontend
npm install
npm run dev
```

Ouvrez ensuite **`http://localhost:3000`** dans votre navigateur.

---

## Comptes de Démonstration (Mot de passe pour tous : `Password123!`)
| Rôle | E-mail |
| :--- | :--- |
| **Admin** | `admin@stayz.com` |
| **Hôtes** | `amine@gmail.com` / `mohamed@gmail.com` / `sophia@stayz.com` |
| **Voyageurs** | `ayman@gmail.com` / `assel@gmail.com` |
