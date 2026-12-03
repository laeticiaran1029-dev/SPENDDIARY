# Composants SpendDiary

Les composants affichent et émettent des événements. Ils n'appellent jamais Firebase.

## CategorySelect.vue
Liste des catégories (`src/constants/categories.js`).

```vue
<CategorySelect v-model="categorie" />
```

## ExpenseForm.vue
- Prop facultative `depense` : préremplit le formulaire (modification).
- Événement `save` : `{ montant, categorie, date_depense, description }`.

```vue
<ExpenseForm @save="ajouter" />
<ExpenseForm :depense="aModifier" @save="modifier" />
```

Sans `depense`, le formulaire se vide dès l'envoi, même si l'enregistrement
échoue. Pour garder la saisie, lui passer un brouillon (voir
`views/AjoutDepense.vue`).

## ExpenseHistory.vue
- Prop `depenses` : liste de dépenses, chacune avec un `id`.
- Événement `edit` : identifiant de la dépense à modifier.
- Événement `delete` : identifiant, émis après confirmation.

```vue
<ExpenseHistory :depenses="depenses" @edit="ouvrirModification" @delete="supprimer" />
```

## Où ils sont utilisés
- `views/AjoutDepense.vue` : ajout d'une dépense.
- `views/Historique.vue` : liste, modification et suppression.