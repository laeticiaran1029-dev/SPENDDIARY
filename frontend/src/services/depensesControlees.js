import { verifierDepense } from './calculs.js'
import { chargerCompte } from './compte.js'
import { donneesDepense } from './dataModel.js'
import { ajouterDepense, modifierDepense } from './depenses.js'

// Une dépense ne peut pas dépasser le reste disponible du compte
export async function ajouterDepenseControlee (depense) {
  const { montant } = donneesDepense(depense)
  verifierDepense((await chargerCompte()).reste, montant)
  return ajouterDepense(depense)
}

// À la modification, l'ancien montant redevient disponible
export async function modifierDepenseControlee (ancienne, nouvelle) {
  const { montant } = donneesDepense(nouvelle)
  verifierDepense((await chargerCompte()).reste + ancienne.montant, montant)
  return modifierDepense(ancienne.id, nouvelle)
}
