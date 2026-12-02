import { idBudgetPourDate } from './dataModel.js'

function montantEntier (valeur, champ, minimum = 0) {
  if (!Number.isSafeInteger(valeur)) {
    throw new TypeError(`${champ} doit être un nombre entier`)
  }
  if (valeur < minimum) {
    throw new RangeError(`${champ} ne peut pas être inférieur à ${minimum}`)
  }

  return valeur
}

function sommeMontants (montants, champ) {
  return montants.reduce((somme, montant) => {
    const total = somme + montantEntier(montant, champ)
    if (!Number.isSafeInteger(total)) {
      throw new RangeError(`${champ} dépasse la valeur maximale autorisée`)
    }

    return total
  }, 0)
}

export function objectif (montantBudget) {
  return Math.round(montantEntier(montantBudget, 'Le budget') * 0.10)
}

export function reste (budget, depenses) {
  if (!budget || typeof budget !== 'object') {
    throw new TypeError('Le budget est requis')
  }

  const montant = montantEntier(budget.montant, 'Le budget', 1)
  const reportRecu = montantEntier(budget.report_recu ?? 0, 'Le report reçu')
  const totalDepenses = montantEntier(depenses, 'Les dépenses')
  const disponible = montant + reportRecu - totalDepenses

  if (!Number.isSafeInteger(disponible)) {
    throw new RangeError('Le reste dépasse la valeur maximale autorisée')
  }

  return disponible
}

export function resteARepartir (budget, depenses, epargneDuJour) {
  const reportEnvoye = montantEntier(budget?.report_envoye ?? 0, 'Le report envoyé')
  const epargne = montantEntier(epargneDuJour, 'L’épargne du jour')
  const disponible = reste(budget, depenses) - reportEnvoye - epargne

  if (!Number.isSafeInteger(disponible)) {
    throw new RangeError('Le reste à répartir dépasse la valeur maximale autorisée')
  }

  return disponible
}

export function iso (date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('La date doit être un objet Date valide')
  }

  return date.getFullYear() + '-' +
    String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0')
}

export function semaine (date) {
  const dateValide = idBudgetPourDate(date)
  const jour = new Date(`${dateValide}T12:00:00`)

  jour.setDate(jour.getDate() - (jour.getDay() + 6) % 7)
  const lundi = iso(jour)
  jour.setDate(jour.getDate() + 6)

  return { lundi, dimanche: iso(jour) }
}

export function objectifHebdomadaire (budgets) {
  if (!Array.isArray(budgets)) {
    throw new TypeError('Les budgets doivent être fournis dans une liste')
  }

  const avecBudget = budgets.filter(budget => budget.montant !== undefined)

  return sommeMontants(avecBudget.map(budget => objectif(budget.montant)), 'L’objectif hebdomadaire')
}

export function epargneReelleSemaine (epargnes, lundi, dimanche) {
  if (!Array.isArray(epargnes)) {
    throw new TypeError('Les épargnes doivent être fournies dans une liste')
  }

  const debut = idBudgetPourDate(lundi)
  const fin = idBudgetPourDate(dimanche)
  if (debut > fin) {
    throw new RangeError('La date de début doit précéder celle de fin')
  }

  const montants = epargnes
    .filter(epargne => {
      const date = idBudgetPourDate(epargne.date_epargne)
      return date >= debut && date <= fin
    })
    .map(epargne => montantEntier(epargne.montant, 'Le montant épargné'))

  return sommeMontants(montants, 'L’épargne réelle')
}
export function lendemain (date) {
  const jour = new Date(`${idBudgetPourDate(date)}T12:00:00`)
  jour.setDate(jour.getDate() + 1)

  return iso(jour)
}

export function verifierRepartition (resteDisponible, report, epargne) {
  const aReporter = montantEntier(report, 'Le montant à reporter')
  const aEpargner = montantEntier(epargne, 'Le montant à épargner')
  const totalDemande = aReporter + aEpargner

  if (totalDemande === 0) {
    throw new RangeError('Indiquez un montant à reporter ou à épargner')
  }
  if (totalDemande > resteDisponible) {
    throw new RangeError(
      `Le total (${totalDemande} Ar) dépasse le reste à répartir (${Math.max(resteDisponible, 0)} Ar)`,
    )
  }
}

export function epargneParDefaut (resteDisponible, report) {
  return Math.max(resteDisponible - (Number(report) || 0), 0)
}

export function verifierDepense (resteDisponible, montant) {
  const depense = montantEntier(montant, 'Le montant de la dépense', 1)

  if (depense > resteDisponible) {
    throw new RangeError(
      `Cette dépense (${depense} Ar) dépasse le reste disponible (${Math.max(resteDisponible, 0)} Ar)`,
    )
  }
}