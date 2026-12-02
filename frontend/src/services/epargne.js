import { addDoc, getDocs, orderBy, query } from 'firebase/firestore'
import { COLLECTIONS, donneesEpargne } from './dataModel.js'
import { collectionDe } from './espace.js'

const epargnes = () => collectionDe(COLLECTIONS.epargnes)

function listeEpargnes (snapshot) {
  return snapshot.docs.map(document => ({ id: document.id, ...document.data() }))
}

export async function ajouterEpargne (montant, date_epargne) {
  return addDoc(epargnes(), donneesEpargne(montant, date_epargne))
}

export async function totalEpargne () {
  const snapshot = await getDocs(epargnes())

  return snapshot.docs.reduce((somme, document) => {
    const montant = document.data().montant
    if (!Number.isSafeInteger(montant)) {
      throw new TypeError('Le montant de chaque épargne doit être un nombre entier')
    }

    return somme + montant
  }, 0)
}

export async function historiqueEpargne () {
  const requete = query(epargnes(), orderBy('date_epargne', 'desc'))
  return listeEpargnes(await getDocs(requete))
}
