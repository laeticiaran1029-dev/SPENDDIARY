const couleurs = {
  Alimentation: '#ff8a3d',
  Transport: '#5b9cf6',
  Shopping: '#f58fb9',
  'Beauté et soins': '#c084fc',
  Études: '#5ecb95',
  Loisirs: '#ffc800',
  Santé: '#ef4444',
  Autres: '#9ca3af',
}

export const couleurDe = categorie => couleurs[categorie] ?? '#9ca3af'

export const ar = montant => `${montant.toLocaleString('fr-FR')} Ar`

// Une date « AAAA-MM-JJ » écrite en toutes lettres : « mercredi 2 décembre »
export function jourLong (date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

// Une date « AAAA-MM-JJ » abrégée : « mer. 2 »
export function jourCourt (date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
  })
}
