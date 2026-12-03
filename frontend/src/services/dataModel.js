export const COLLECTIONS = Object.freeze({
  budgets: 'budgets',
  depenses: 'depenses',
  epargnes: 'epargnes',
  reports: 'reports',
  objectifs: 'objectifs',
})

function dateIso (date, champ) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new TypeError(`${champ} doit être une date au format AAAA-MM-JJ`)
  }

  const parsed = new Date(`${date}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new RangeError(`${champ} doit être une date valide`)
  }

  return date
}

function montantAr (montant) {
  if (typeof montant !== 'number' && typeof montant !== 'string') {
    throw new TypeError('Le montant doit être un nombre entier en Ar')
  }

  if (typeof montant === 'string' && montant.trim() === '') {
    throw new TypeError('Le montant doit être un nombre entier en Ar')
  }

  const valeur = Number(montant)
  if (!Number.isSafeInteger(valeur) || valeur <= 0) {
    throw new RangeError('Le montant doit être un nombre entier positif en Ar')
  }

  return valeur
}

export const idBudgetPourDate = date => dateIso(date, 'date_budget')

export function donneesBudget (date, montant) {
  return {
    date_budget: dateIso(date, 'date_budget'),
    montant: montantAr(montant),
  }
}

export function donneesDepense ({ montant, description = '', categorie, date_depense }) {
  const date = dateIso(date_depense, 'date_depense')

  if (typeof categorie !== 'string' || categorie.trim() === '') {
    throw new TypeError('La catégorie est requise')
  }
  if (typeof description !== 'string') {
    throw new TypeError('La description doit être un texte')
  }

  return {
    montant: montantAr(montant),
    description: description.trim(),
    categorie,
    date_depense: date,
    id_budget: idBudgetPourDate(date),
  }
}

export function donneesEpargne (montant, date_epargne) {
  return {
    montant: montantAr(montant),
    date_epargne: dateIso(date_epargne, 'date_epargne'),
  }
}

export function donneesReport (date_source, date_destination, montant) {
  return {
    date_source: dateIso(date_source, 'date_source'),
    date_destination: dateIso(date_destination, 'date_destination'),
    montant: montantAr(montant),
  }
}
