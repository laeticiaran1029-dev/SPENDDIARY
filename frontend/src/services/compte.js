// Le compte : reste disponible = argent reçu − dépenses − épargne
import { deleteDoc, getDoc, getDocs, setDoc, writeBatch } from 'firebase/firestore'
import { verifierDepense } from './calculs.js'
import { COLLECTIONS, donneesBudget, donneesEpargne } from './dataModel.js'
import { historique } from './depenses.js'
import { ajouterEpargne, historiqueEpargne } from './epargne.js'
import { collectionDe, documentDe } from './espace.js'

const somme = liste => liste.reduce((total, element) => total + (element.montant ?? 0), 0)

export async function chargerCompte () {
  const budgets = (await getDocs(collectionDe(COLLECTIONS.budgets))).docs.map(d => ({ id: d.id, ...d.data() }))
  const depenses = await historique()
  const epargnes = await historiqueEpargne()
  const recu = somme(budgets)
  const depense = somme(depenses)
  const epargne = somme(epargnes)

  return { budgets, depenses, epargnes, recu, depense, epargne, reste: recu - depense - epargne }
}

export async function epargner (montant, date) {
  const donnees = donneesEpargne(montant, date)
  const { reste } = await chargerCompte()
  if (donnees.montant > reste) {
    throw new RangeError(`Il ne reste que ${Math.max(reste, 0)} Ar disponibles`)
  }
  return ajouterEpargne(donnees.montant, date)
}

// Objectif d'épargne d'une semaine, identifié par la date du lundi
export async function objectifDeSemaine (lundi) {
  const document = await getDoc(documentDe(COLLECTIONS.objectifs, lundi))
  return document.exists() ? document.data().montant : 0
}

export async function enregistrerObjectif (lundi, montant) {
  const valeur = Number(montant)
  if (!Number.isSafeInteger(valeur) || valeur <= 0) {
    throw new RangeError('L’objectif doit être un nombre entier supérieur à 0')
  }
  await setDoc(documentDe(COLLECTIONS.objectifs, lundi), { lundi, montant: valeur })
}
export async function supprimerObjectif (lundi) {
  await deleteDoc(documentDe(COLLECTIONS.objectifs, lundi))
}
// Modifier ou supprimer une somme reçue (« recu ») ou une épargne (« epargne »)
const nomDe = type => (type === 'recu' ? COLLECTIONS.budgets : COLLECTIONS.epargnes)

export async function modifierMouvement (type, ligne, montant) {
  const donnees = type === 'recu'
    ? donneesBudget(ligne.date, montant)
    : donneesEpargne(montant, ligne.date)
  const { reste } = await chargerCompte()
  const difference = donnees.montant - ligne.montant
  const nouveauReste = type === 'recu' ? reste + difference : reste - difference
  if (difference !== 0 && nouveauReste < 0) {
    throw new RangeError('Impossible : le reste disponible deviendrait négatif')
  }
  await setDoc(documentDe(nomDe(type), ligne.cle), donnees)
}

export async function supprimerMouvement (type, ligne) {
  if (type === 'recu') {
    const { reste } = await chargerCompte()
    if (reste - ligne.montant < 0) {
      throw new RangeError('Impossible : cet argent est déjà dépensé ou épargné')
    }
  }
  await deleteDoc(documentDe(nomDe(type), ligne.cle))
}
// Retire une somme de l'épargne (les plus récentes d'abord) : elle redevient disponible
export async function retirerEpargne (montant) {
  const valeur = Number(montant)
  if (!Number.isSafeInteger(valeur) || valeur <= 0) {
    throw new RangeError('Le montant doit être un nombre entier supérieur à 0')
  }
  const { epargnes, epargne } = await chargerCompte()
  if (valeur > epargne) {
    throw new RangeError(`Votre épargne n’est que de ${epargne} Ar`)
  }

  const lot = writeBatch(collectionDe(COLLECTIONS.epargnes).firestore)
  let aRetirer = valeur
  for (const ligne of epargnes) {
    if (aRetirer <= 0) break
    const document = documentDe(COLLECTIONS.epargnes, ligne.id)
    if (ligne.montant <= aRetirer) lot.delete(document)
    else lot.set(document, donneesEpargne(ligne.montant - aRetirer, ligne.date_epargne))
    aRetirer -= ligne.montant
  }
  await lot.commit()
}