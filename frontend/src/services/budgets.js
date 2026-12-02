import { getDoc, getDocs, increment, query, setDoc, where } from 'firebase/firestore'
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

// Ajoute de l'argent reçu au budget du jour. On peut en recevoir plusieurs fois
// dans la journée : chaque somme s'additionne au budget déjà saisi.
export async function ajouterAuBudget (date, montant) {
  const donnees = donneesBudget(date, montant)

  await setDoc(
    documentDe(COLLECTIONS.budgets, idBudgetPourDate(date)),
    { date_budget: donnees.date_budget, montant: increment(donnees.montant) },
    { merge: true },
  )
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
