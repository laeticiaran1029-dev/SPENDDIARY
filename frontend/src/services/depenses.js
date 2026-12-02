import {
  addDoc,
  deleteDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { COLLECTIONS, donneesDepense, idBudgetPourDate } from './dataModel.js'
import { collectionDe, documentDe } from './espace.js'

const depenses = () => collectionDe(COLLECTIONS.depenses)
const listeDepenses = snapshot =>
  snapshot.docs.map(document => ({ id: document.id, ...document.data() }))

function documentDepense (id) {
  if (typeof id !== 'string' || id.trim() === '') {
    throw new TypeError('L’identifiant de la dépense est requis')
  }

  return documentDe(COLLECTIONS.depenses, id)
}

export async function ajouterDepense (depense) {
  return addDoc(depenses(), donneesDepense(depense))
}

export async function modifierDepense (id, depense) {
  return updateDoc(documentDepense(id), donneesDepense(depense))
}

export async function supprimerDepense (id) {
  return deleteDoc(documentDepense(id))
}

export async function depensesDu (date) {
  const dateValide = idBudgetPourDate(date)
  const requete = query(depenses(), where('date_depense', '==', dateValide))
  return listeDepenses(await getDocs(requete))
}

export async function historique () {
  const requete = query(depenses(), orderBy('date_depense', 'desc'))
  return listeDepenses(await getDocs(requete))
}

export function total (liste) {
  return liste.reduce((somme, depense) => {
    if (!Number.isSafeInteger(depense.montant)) {
      throw new TypeError('Le montant de chaque dépense doit être un nombre entier')
    }

    return somme + depense.montant
  }, 0)
}
