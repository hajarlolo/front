# Guide de Test - Gestion des Rôles et Utilisateurs

## Backend Connecté ✅

Le backend a été mis à jour avec le système de rôles et permissions dynamiques.

### Endpoints Disponibles

#### Rôles
- `GET /api/roles` - Liste tous les rôles
- `GET /api/roles/permissions` - Liste toutes les permissions
- `POST /api/roles` - Créer un nouveau rôle
  ```json
  {
    "name": "GESTIONNAIRE_OFFRES",
    "permissions": ["offer:read", "offer:create", "offer:edit"]
  }
  ```
- `PUT /api/roles/{id}` - Modifier un rôle
- `DELETE /api/roles/{id}` - Supprimer un rôle

#### Utilisateurs
- `GET /api/users` - Liste tous les utilisateurs (ADMIN)
- `POST /api/users` - Créer un utilisateur
  ```json
  {
    "email": "user@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "0612345678",
    "role": "USER"
  }
  ```
- `PUT /api/users/{id}` - Modifier un utilisateur
- `DELETE /api/users/{id}` - Supprimer un utilisateur

### Permissions Initialisées

Le système a créé automatiquement ces permissions:
- `offer:read` - Voir les offres
- `offer:create` - Créer des offres
- `offer:edit` - Modifier des offres
- `offer:delete` - Supprimer des offres
- `user:read` - Voir les utilisateurs
- `user:edit` - Modifier les utilisateurs
- `user:delete` - Supprimer les utilisateurs

### Rôles Initialisés

- **ADMIN** - Toutes les permissions
- **USER** - Lecture seule des offres
- **CLIENT** - Lecture seule des offres

### Utilisateurs de Test

- **Admin**: `admin@test.com` / `admin123` (rôle: ADMIN)
- **Client**: `client@test.com` / `client123` (rôle: CLIENT)

## Frontend Connecté ✅

### Onglet "Utilisateurs"
1. Affiche la liste des utilisateurs avec leur rôle
2. Bouton "Ajouter Utilisateur" - Crée un utilisateur avec un rôle
3. Bouton "Modifier" - Modifie les infos d'un utilisateur
4. Bouton "Supprimer" - Supprime un utilisateur

### Onglet "Rôles & Permissions"
1. Affiche la liste des rôles avec leurs permissions
2. Bouton "Ajouter Rôle" - Ouvre le modal de création
3. Dans le modal:
   - Champ "Nom du Rôle"
   - Matrice de permissions par module (Offres, Utilisateurs, Abonnements)
   - Cochez les permissions souhaitées
   - Cliquez "Enregistrer le Rôle"

## Test Complet

### 1. Créer un Nouveau Rôle
1. Allez dans "Paramètres" → Onglet "Rôles & Permissions"
2. Cliquez "Ajouter Rôle"
3. Nom: "GESTIONNAIRE_OFFRES"
4. Cochez: Offres > Voir, Créer, Modifier
5. Cliquez "Enregistrer le Rôle"
6. ✅ Le rôle apparaît dans la liste

### 2. Créer un Utilisateur avec ce Rôle
1. Allez dans l'onglet "Utilisateurs"
2. Cliquez "Ajouter Utilisateur"
3. Remplissez les champs
4. Sélectionnez le rôle "GESTIONNAIRE_OFFRES"
5. Cliquez "Enregistrer"
6. ✅ L'utilisateur apparaît avec son rôle

### 3. Modifier un Rôle
1. Dans "Rôles & Permissions", cliquez sur "Modifier" d'un rôle
2. Ajoutez/retirez des permissions
3. Cliquez "Enregistrer le Rôle"
4. ✅ Les permissions sont mises à jour

## Vérification Backend

Ouvrez votre navigateur:
- Swagger UI: http://localhost:8085/swagger-ui.html
- Testez les endpoints `/api/roles` et `/api/users`

## Notes Importantes

- ⚠️ La suppression d'un rôle nécessite de réassigner les utilisateurs
- ⚠️ Le rôle ADMIN ne peut pas être supprimé
- ✅ Les permissions sont stockées en base de données
- ✅ Les rôles sont dynamiques et peuvent être créés à la volée
