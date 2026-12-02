import { budgetDu } from './budgets.js'
import { verifierDepense } from './calculs.js'
import { donneesDepense } from './dataModel.js'
import { ajouterDepense } from './depenses.js'
import { resteARepartirDu } from './reports.js'

export async function ajouterDepenseControlee (depense) {
  const { montant, date_depense } = donneesDepense(depense)
  const budget = await budgetDu(date_depense)

  if (!budget || budget.montant === undefined) {
    throw new RangeError('Saisissez d’abord le budget de ce jour')
  }

  verifierDepense(await resteARepartirDu(date_depense), montant)

  return ajouterDepense(depense)
}