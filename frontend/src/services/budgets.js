import { addDoc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { COLLECTIONS, donneesBudget, idBudgetPourDate } from './dataModel.js'
import { collectionDe, documentDe } from './espace.js'

export async function enregistrerBudget (date, montant) {
  const id = idBudgetPourDate(date)
  await setDoc(
    documentDe(COLLECTIONS.budgets, id),
    donneesBudget(date, montant),
    { merge: true },
  )
}

// Chaque somme reçue est enregistrée sur sa propre ligne
export async function ajouterAuBudget (date, montant) {
  await addDoc(collectionDe(COLLECTIONS.budgets), donneesBudget(date, montant))
}

export async function budgetDu (date) {
  const id = idBudgetPourDate(date)
  const snapshot = await getDoc(documentDe(COLLECTIONS.budgets, id))

  return snapshot.exists()
    ? { id: snapshot.id, report_recu: 0, report_envoye: 0, ...snapshot.data() }
    : null
}

export async function budgetsSemaine (lundi, dimanche) {
  const debut = idBudgetPourDate(lundi)
  const fin = idBudgetPourDate(dimanche)

  if (debut > fin) {
    throw new RangeError('La date du lundi doit précéder celle du dimanche')
  }

  const requete = query(
    collectionDe(COLLECTIONS.budgets),
    where('date_budget', '>=', debut),
    where('date_budget', '<=', fin),
  )
  const snapshot = await getDocs(requete)

  return snapshot.docs.map(document => ({ id: document.id, ...document.data() }))
}
