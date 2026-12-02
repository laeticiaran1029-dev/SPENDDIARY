// Test de développement : écrit, relit puis supprime des données dans Firestore.
import { deleteDoc } from 'firebase/firestore'
import { COLLECTIONS } from './dataModel.js'
import { documentDe } from './espace.js'
import { budgetDu, budgetsSemaine, enregistrerBudget } from './budgets.js'
import {
  ajouterDepense,
  depensesDu,
  historique,
  modifierDepense,
  supprimerDepense,
  total,
} from './depenses.js'
import { ajouterEpargne, historiqueEpargne, totalEpargne } from './epargne.js'

// Date ancienne pour ne jamais toucher aux vraies données
const DATE_TEST = '2000-01-01'
const DELAI_MAX = 15000

function verifier (condition, etape) {
  if (!condition) throw new Error(`Échec : ${etape}`)
}

// Firestore peut attendre indéfiniment le serveur : on limite chaque étape.
function creerSuivi (onEtape) {
  return async function etape (nom, action) {
    onEtape(nom)
    let minuteur
    const limite = new Promise((resolve, reject) => {
      minuteur = setTimeout(
        () => reject(new Error(`Aucune réponse de Firestore à l’étape « ${nom} ».`)),
        DELAI_MAX,
      )
    })

    try {
      return await Promise.race([action(), limite])
    } finally {
      clearTimeout(minuteur)
    }
  }
}

// Supprime uniquement les données créées par ce test
async function nettoyer () {
  for (const depense of await depensesDu(DATE_TEST)) {
    if (depense.description === 'Test') await supprimerDepense(depense.id)
  }

  for (const epargne of await historiqueEpargne()) {
    if (epargne.date_epargne === DATE_TEST && epargne.montant === 5000) {
      await deleteDoc(documentDe(COLLECTIONS.epargnes, epargne.id))
    }
  }

  const budget = await budgetDu(DATE_TEST)
  if (budget && [50000, 60000].includes(budget.montant)) {
    await deleteDoc(documentDe(COLLECTIONS.budgets, DATE_TEST))
  }
}

export async function testConnexion (onEtape = () => {}) {
  const etape = creerSuivi(onEtape)

  await etape('nettoyage initial', nettoyer)
  verifier(
    await etape('lecture du budget', () => budgetDu(DATE_TEST)) === null,
    `un autre budget existe au ${DATE_TEST}, test annulé`,
  )

  let reussi = false

  try {
    await etape('ajout du budget', () => enregistrerBudget(DATE_TEST, 50000))
    await etape('modification du budget', () => enregistrerBudget(DATE_TEST, 60000))
    const budget = await etape('relecture du budget', () => budgetDu(DATE_TEST))
    verifier(budget?.montant === 60000, 'budget')
    const semaine = await etape(
      'budgets de la semaine',
      () => budgetsSemaine(DATE_TEST, '2000-01-02'),
    )
    verifier(semaine.length === 1, 'budgets de la semaine')

    const depense = {
      montant: 10000,
      description: 'Test',
      categorie: 'Alimentation',
      date_depense: DATE_TEST,
    }
    const { id: idDepense } = await etape('ajout de la dépense', () => ajouterDepense(depense))
    await etape(
      'modification de la dépense',
      () => modifierDepense(idDepense, { ...depense, montant: 12000 }),
    )
    const duJour = await etape('dépenses du jour', () => depensesDu(DATE_TEST))
    verifier(total(duJour) === 12000, 'dépense du jour')
    const anciennes = await etape('historique des dépenses', historique)
    verifier(anciennes.some(d => d.id === idDepense), 'historique')
    await etape('suppression de la dépense', () => supprimerDepense(idDepense))
    const restantes = await etape('contrôle de la suppression', () => depensesDu(DATE_TEST))
    verifier(restantes.length === 0, 'suppression')

    const avant = await etape('total épargné', totalEpargne)
    const { id: idEpargne } = await etape(
      'ajout de l’épargne',
      () => ajouterEpargne(5000, DATE_TEST),
    )
    const apres = await etape('nouveau total épargné', totalEpargne)
    verifier(apres === avant + 5000, 'total épargné')
    const versements = await etape('historique de l’épargne', historiqueEpargne)
    verifier(versements.some(e => e.id === idEpargne), 'historique de l’épargne')

    reussi = true
  } finally {
    try {
      await etape('nettoyage final', nettoyer)
    } catch (error) {
      // Après un échec, on garde l'erreur d'origine
      if (reussi) throw error
      console.error('Nettoyage du test impossible :', error)
    }
  }
}
