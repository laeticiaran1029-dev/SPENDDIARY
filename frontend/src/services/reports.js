import {
  doc,
  getDocs,
  increment,
  orderBy,
  query,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase.js'
import { budgetDu } from './budgets.js'
import { lendemain, resteARepartir, verifierRepartition } from './calculs.js'
import { COLLECTIONS, donneesEpargne, donneesReport, idBudgetPourDate } from './dataModel.js'
import { depensesDu, total } from './depenses.js'
import { historiqueEpargne } from './epargne.js'
import { collectionDe, documentDe } from './espace.js'

export async function reporter (date, montant) {
  const jour = idBudgetPourDate(date)
  const demain = lendemain(jour)
  const report = donneesReport(jour, demain, montant)

  // Tout est écrit en une seule fois : si une étape échoue, rien n'est enregistré
  const batch = writeBatch(db)

  batch.set(doc(collectionDe(COLLECTIONS.reports)), report)
  batch.set(
    documentDe(COLLECTIONS.budgets, jour),
    { report_envoye: increment(report.montant) },
    { merge: true },
  )
  batch.set(
    documentDe(COLLECTIONS.budgets, demain),
    { date_budget: demain, report_recu: increment(report.montant) },
    { merge: true },
  )

  await batch.commit()
}

const listeReports = snapshot =>
  snapshot.docs.map(document => ({ id: document.id, ...document.data() }))

export async function reportsRecus (date) {
  const jour = idBudgetPourDate(date)
  const requete = query(
    collectionDe(COLLECTIONS.reports),
    where('date_destination', '==', jour),
  )

  return listeReports(await getDocs(requete))
}

export async function historiqueReports () {
  const requete = query(
    collectionDe(COLLECTIONS.reports),
    orderBy('date_source', 'desc'),
  )

  return listeReports(await getDocs(requete))
}

export async function resteARepartirDu (date) {
  const jour = idBudgetPourDate(date)
  const budget = await budgetDu(jour)

  // Pas encore de budget saisi ce jour-là : rien à répartir
  if (!budget || budget.montant === undefined) return 0

  const depenses = total(await depensesDu(jour))
  const epargneDuJour = (await historiqueEpargne())
    .filter(epargne => epargne.date_epargne === jour)
    .reduce((somme, epargne) => somme + epargne.montant, 0)

  return resteARepartir(budget, depenses, epargneDuJour)
}

export async function repartirReste (date, report, epargne) {
  const jour = idBudgetPourDate(date)
  const demain = lendemain(jour)

  verifierRepartition(await resteARepartirDu(jour), report, epargne)

  // Tout est écrit en une seule fois : si une étape échoue, rien n'est enregistré
  const batch = writeBatch(db)

  if (report > 0) {
    batch.set(doc(collectionDe(COLLECTIONS.reports)), donneesReport(jour, demain, report))
    batch.set(
      documentDe(COLLECTIONS.budgets, jour),
      { report_envoye: increment(report) },
      { merge: true },
    )
    batch.set(
      documentDe(COLLECTIONS.budgets, demain),
      { date_budget: demain, report_recu: increment(report) },
      { merge: true },
    )
  }

  if (epargne > 0) {
    batch.set(doc(collectionDe(COLLECTIONS.epargnes)), donneesEpargne(epargne, jour))
  }

  await batch.commit()
}
