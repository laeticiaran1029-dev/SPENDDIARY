// Calculs de l'objectif d'épargne : fonctions pures, sans Firebase.
import { iso, semaine } from './calculs.js'

// Nombre de jours du lundi au vendredi entre deux dates incluses
export function joursOuvres (debut, fin) {
  let nombre = 0
  for (const jour = new Date(`${debut}T12:00:00`); iso(jour) <= fin; jour.setDate(jour.getDate() + 1)) {
    if (jour.getDay() !== 0 && jour.getDay() !== 6) nombre++
  }
  return nombre
}

// Combien épargner aujourd'hui pour atteindre l'objectif de la semaine
export function planSemaine (objectif, epargnes, aujourdhui) {
  const { lundi, dimanche } = semaine(aujourdhui)
  const somme = filtre => epargnes.filter(filtre).reduce((total, e) => total + e.montant, 0)
  const epargne = somme(e => e.date_epargne >= lundi && e.date_epargne <= dimanche)
  const duJour = somme(e => e.date_epargne === aujourdhui)
  const manquant = Math.max(objectif - epargne, 0)
  const restants = joursOuvres(aujourdhui, dimanche)
  // Week-end : plus de jour travaillé, tout le manquant est proposé
  const conseil = restants > 0
    ? Math.max(Math.ceil(Math.max(objectif - (epargne - duJour), 0) / restants) - duJour, 0)
    : manquant

  return {
    epargne,
    manquant,
    aujourdhui: Math.min(conseil, manquant),
       pourcentage: objectif > 0 ? Math.max(0, Math.min(100, Math.floor(epargne * 100 / objectif))) : 0,
  }
}
