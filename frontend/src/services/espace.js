import { collection, doc } from 'firebase/firestore'
import { auth } from './auth.js'
import { db } from './firebase.js'

const RACINE = 'utilisateurs'

function identifiant () {
  const utilisateur = auth.currentUser

  if (!utilisateur) throw new Error('Vous devez être connecté')

  return utilisateur.uid
}

// Chaque compte a son propre espace : utilisateurs/{uid}/budgets, depenses, epargnes, reports.
// Les noms de champs et les identifiants de documents ne changent pas.
export const collectionDe = nom => collection(db, RACINE, identifiant(), nom)

export const documentDe = (nom, id) => doc(db, RACINE, identifiant(), nom, id)
