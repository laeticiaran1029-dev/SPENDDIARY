import { iso, verifierDepense } from './calculs.js'
import { chargerCompte } from './compte.js'
import { donneesDepense } from './dataModel.js'
import { ajouterDepense, modifierDepense } from './depenses.js'

// Une dépense se saisit uniquement à la date du jour,
// et ne peut pas dépasser le reste disponible du compte
export async function ajouterDepenseControlee (depense) {
  const { montant, date_depense } = donneesDepense(depense)
  if (date_depense !== iso(new Date())) {
    throw new RangeError('Une dépense ne peut être saisie que pour aujourd’hui')
  }
  verifierDepense((await chargerCompte()).reste, montant)
  return ajouterDepense(depense)
}

// À la modification, la date d'origine est conservée
// et l'ancien montant redevient disponible
export async function modifierDepenseControlee (ancienne, nouvelle) {
  const { montant, date_depense } = donneesDepense(nouvelle)
  if (date_depense !== ancienne.date_depense) {
    throw new RangeError('La date d’une dépense ne peut pas être changée')
  }
  verifierDepense((await chargerCompte()).reste + ancienne.montant, montant)
  return modifierDepense(ancienne.id, nouvelle)
}