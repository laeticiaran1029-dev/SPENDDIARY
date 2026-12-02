# SpendDiary : mettre en place Firebase, étape par étape

Ce guide va de la création du projet Firebase jusqu'à une dépense visible dans la base.

> Les noms des menus de la console Firebase peuvent légèrement changer.
>
> Pour SpendDiary, le projet `spenddiary-facee` **existe déjà**. Les étapes 1 à 4 servent à comprendre ou à refaire l'installation avec un nouveau projet. Pour reprendre le projet existant sur un autre ordinateur, commencez à l'étape 5.

## 0. Prérequis

- Node.js (version 22.12 ou plus récente) et npm
- VS Code
- Git
- Un compte Google

Pour vérifier les versions :

```bash
node -v
npm -v
git --version
```

## 1. Créer le projet Firebase

1. Ouvrir <https://console.firebase.google.com>.
2. Cliquer sur **Créer un projet**.
3. Saisir le nom `spenddiary`.
4. Google Analytics est inutile ici : le désactiver.
5. Valider.

### Ajouter l'application Web

1. Sur la page d'accueil du projet, cliquer sur **Ajouter une application**.
2. Choisir l'icône Web `</>`.
3. Saisir le nom `SpendDiary Web`, puis enregistrer l'application.
4. Copier l'objet `firebaseConfig` affiché. Il servira à l'étape 6.

On peut le retrouver dans **Paramètres** (roue dentée), **Paramètres du projet**, section **Vos applications**.

## 2. Créer la base Firestore

1. Dans la barre de gauche, ouvrir **Firestore** (traits empilés).
2. Cliquer sur **Créer une base de données**.
3. Garder l'identifiant `(default)`.
4. Choisir une région en Europe (le projet actuel utilise `eur3`). La région ne peut plus être changée ensuite.
5. Choisir le **mode production** : la base reste fermée jusqu'à la publication de la règle (étape 4).

Il n'y a ni table ni fichier SQL à créer.

| En SQL  | Dans Firestore | Exemple           |
|---------|----------------|-------------------|
| Table   | Collection     | `depenses`        |
| Ligne   | Document       | une dépense       |
| Colonne | Champ          | `montant: 10000`  |

Une collection apparaît automatiquement à l'écriture de son premier document.

## 3. Activer les méthodes de connexion

L'application permet de **s'inscrire** et de **se connecter** avec une adresse e-mail ou avec Google. Les comptes se créent depuis l'écran de connexion : il n'y a plus de compte à créer à la main.

1. Dans la barre de gauche, ouvrir **Authentication** (icône des deux personnes).
2. Cliquer sur **Commencer** si le bouton est affiché.
3. Onglet **Méthode de connexion**, puis **Ajouter un fournisseur** :
   - **Adresse e-mail/Mot de passe** : activer, puis enregistrer. Le lien par e-mail n'est pas nécessaire.
   - **Google** : activer, choisir une adresse e-mail d'assistance pour le projet, puis enregistrer.
4. Onglet **Paramètres**, puis **Domaines autorisés** : `localhost` doit y figurer. Pour un site publié, ajouter son domaine.

Les mots de passe ne doivent jamais être écrits dans le code ni envoyés sur Git.

## 4. Publier les règles de sécurité

Chaque compte a son propre espace dans la base : `utilisateurs/{identifiant du compte}/budgets`, `depenses`, `epargnes` et `reports`. Une personne ne peut lire ni écrire que dans son espace.

1. Ouvrir **Firestore**, puis l'onglet **Règles**.
2. Effacer tout le contenu.
3. Coller la règle ci-dessous.
4. Cliquer sur **Publier**.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Chaque compte n'a accès qu'à son propre espace : utilisateurs/{uid}/...
    match /utilisateurs/{uid}/{col}/{docId} {
      allow read, write: if request.auth != null
        && request.auth.uid == uid
        && col in ['budgets', 'depenses', 'epargnes', 'reports'];
    }
  }
}
```

Cette règle est aussi dans le fichier `firestore.rules`. **Modifier ce fichier ne publie rien** : avec cette méthode manuelle, il faut coller son contenu dans la console. Aucun UID n'est à recopier.

Ne pas retirer les conditions `request.auth`, sinon la base ne serait plus protégée.

## 5. Installer le projet

Si le projet n'est pas encore sur l'ordinateur, le cloner avec `git clone`, puis passer sur la branche `maeva` (`git switch maeva`). Le travail doit d'abord avoir été poussé sur GitHub.

Dans le terminal de VS Code, depuis la racine `SpendDiary` :

```bash
cd frontend
npm install
```

Le SDK Firebase est déjà listé dans `frontend/package.json`. Pour un projet qui ne l'a pas encore :

```bash
npm install firebase
```

**Toujours lancer les commandes npm dans `frontend`**, pas à la racine.

## 6. Relier le code à Firebase

Le fichier `frontend/src/services/firebase.js` a cette forme :

```js
import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: '...',
  authDomain: '...',
  projectId: '...',
  storageBucket: '...',
  messagingSenderId: '...',
  appId: '...'
}

export const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
```

- Avec un nouveau projet, remplacer les valeurs par celles copiées à l'étape 1.
- La clé `apiKey` Web n'est pas un mot de passe. La protection des données vient de la connexion et des règles Firestore.
- Ne jamais mettre de clé de compte de service (clé privée) dans le frontend.

### Rôle des autres fichiers (`frontend/src/services/`)

Ils sont déjà écrits dans le projet.

| Fichier            | Rôle                                                  |
|--------------------|-------------------------------------------------------|
| `auth.js`          | Connexion et déconnexion                              |
| `dataModel.js`     | Noms des collections et validation des données        |
| `budgets.js`       | Enregistrer et lire les budgets (jour et semaine)     |
| `depenses.js`      | Ajouter, modifier, supprimer, lire et additionner     |
| `epargne.js`       | Ajouter une épargne, total et historique              |
| `testConnexion.js` | Test d'écriture et de relecture (développement)       |

## 7. Lancer l'application et se connecter

Depuis `frontend` :

```bash
npm run dev
```

1. Ouvrir l'adresse affichée, en général <http://localhost:5173>.
2. Sur l'écran de connexion, cliquer sur **S'inscrire** pour créer un compte avec une adresse e-mail, ou sur **Continuer avec Google**.
3. Le Dashboard doit apparaître avec « Bonjour, » suivi du prénom.

Pour se déconnecter, utiliser **Déconnexion** en haut à droite de l'Accueil. Laisser le terminal ouvert : `Ctrl+C` arrête le serveur.

## 8. Tester Firestore

Le bouton « Tester Firestore » n'est plus dans l'écran. Le test reste disponible depuis la console du navigateur (**F12**, onglet **Console**), une fois connecté :

```js
const { testConnexion } = await import('/src/services/testConnexion.js')
await testConnexion(etape => console.log(etape))
console.log('Firestore OK')
```

Le test porte sur les budgets, les dépenses et l'épargne, à la date du `2000-01-01`, dans l'espace du compte connecté. Il supprime ensuite ses données : il est donc normal de ne rien voir de nouveau dans la base.

## 9. Ajouter un budget et une dépense

Dans l'application : saisir le budget du jour sur l'Accueil, utiliser **+ Argent reçu** pour en ajouter, et le bouton **+** de la barre du bas pour une dépense.

Pour aller plus vite, on peut aussi utiliser la console **du navigateur** :

1. Sur la page de l'application (`localhost:5173`, et non le site Firebase), rester connecté.
2. Appuyer sur **F12**, puis ouvrir l'onglet **Console**.
3. Coller le code ci-dessous, puis appuyer sur **Entrée**. Si Chrome bloque le collage, taper d'abord `allow pasting`. En général, ne coller dans cette console que du code que l'on comprend.

```js
const { ajouterAuBudget } = await import('/src/services/budgets.js')
const { ajouterDepense } = await import('/src/services/depenses.js')

await ajouterAuBudget('2026-12-01', 50000)
await ajouterDepense({
  montant: 10000,
  description: 'Déjeuner',
  categorie: 'Alimentation',
  date_depense: '2026-12-01'
})
```

La console peut afficher `undefined` ou la référence du document créé : ce n'est pas une erreur.

Relancer ce code **ajoute 50 000 Ar au budget** et **une nouvelle dépense** à chaque fois.

## 10. Vérifier le résultat

1. Revenir dans la console Firebase, ouvrir **Firestore**.
2. Cliquer sur l'icône 🏠 pour revenir à la racine.
3. La collection `utilisateurs` doit apparaître. Ouvrir le document de votre compte (son identifiant est visible dans Authentication, colonne « ID utilisateur »), puis les sous-collections `budgets` et `depenses`.
4. Cliquer sur `depenses`, puis sur le document. Il doit contenir :

| Champ          | Valeur           | Type   |
|----------------|------------------|--------|
| `categorie`    | `"Alimentation"` | texte  |
| `date_depense` | `"2026-12-01"`   | texte  |
| `description`  | `"Déjeuner"`     | texte  |
| `id_budget`    | `"2026-12-01"`   | texte  |
| `montant`      | `10000`          | nombre |

`id_budget` est ajouté automatiquement par `ajouterDepense()`. Dans `budgets`, l'identifiant du document est la date.

## 11. Nettoyer les données d'essai

- **Anciennes collections à la racine** (`budgets`, `depenses`, `epargnes`, `reports`, `test`), créées avant que chaque compte ait son espace : l'application ne les lit plus. Cliquer sur **⋮** à côté de leur nom, puis **Supprimer la collection**. Ne pas toucher à `utilisateurs`.
- **Budget et dépense d'exemple** : s'ils ne sont pas réels, les supprimer avec **⋮** sur chaque document pour ne pas fausser les totaux.

Une suppression est définitive : vérifier le nom avant de confirmer.

## 12. Enregistrer le travail avec Git

Depuis la racine `SpendDiary` :

```bash
git status
git add chemin/du/fichier
git commit -m "Message décrivant le changement"
git push
```

Ajouter les fichiers un par un et éviter `git add .` : à la racine, `node_modules/`, `package.json`, `package-lock.json` et `firebase.js` semblent venir d'une installation faite dans le mauvais dossier.

## En cas de problème

| Problème | À vérifier |
|----------|------------|
| « Adresse e-mail ou mot de passe incorrect » | Le compte dans Authentication |
| « Accès refusé » | La règle est publiée, l'UID est identique, la connexion est faite. Attendre une minute |
| « Aucune réponse de Firestore à l'étape… » | La connexion Internet, l'existence de la base, les erreurs dans les onglets Console et Network |
| Alerte jaune `BloomFilterError` | C'est un avertissement ; se fier au message final du test |
| La page ne s'ouvre pas | `npm run dev` est lancé dans `frontend`, et l'adresse est celle du terminal |
| Les collections n'apparaissent pas | Revenir avec 🏠, vérifier le projet choisi et les erreurs de la console |
