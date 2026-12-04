<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonItem,
  IonModal, IonNote, IonPage, IonTitle, IonToolbar,
  actionSheetController, alertController,
} from '@ionic/vue'
import {
  arrowDownOutline, arrowUpOutline, ellipsisVertical, refreshOutline, walletOutline,
} from 'ionicons/icons'
import ExpenseForm from '../components/ExpenseForm.vue'
import { iso } from '../services/calculs.js'
import { chargerCompte, modifierMouvement, retirerEpargne, supprimerMouvement } from '../services/compte.js'
import { supprimerDepense } from '../services/depenses.js'
import { modifierDepenseControlee } from '../services/depensesControlees.js'
import { ar } from '../services/formats.js'

const filtres = [
  { id: 'depenses', nom: 'Dépenses' },
  { id: 'recu', nom: 'Reçu' },
  { id: 'epargne', nom: 'Épargne' },
]
const filtre = ref('depenses')
const compte = ref(null)
const erreur = ref('')

// Chaque onglet donne des lignes de la même forme
const lignes = computed(() => {
  if (!compte.value) return []
  const { depenses, budgets, epargnes } = compte.value

  if (filtre.value === 'depenses') {
    return [
      ...depenses.map(d => ({
        cle: d.id, date: d.date_depense, montant: d.montant, titre: d.categorie,
        detail: d.description, signe: '−', ton: 'sortie', icone: arrowUpOutline,
        type: 'depense', source: d,
      })),
      ...epargnes.filter(e => e.montant > 0).map(e => ({
        cle: e.id, date: e.date_epargne, montant: e.montant, titre: 'Envoyé à l’épargne',
        signe: '−', ton: 'mise', icone: walletOutline, type: 'depot',
      })),
    ]
  }

  if (filtre.value === 'recu') {
    return [
      ...budgets.map(b => ({
        cle: b.id, date: b.date_budget, montant: b.montant, titre: 'Argent reçu',
        signe: '+', ton: 'entree', icone: arrowDownOutline, type: 'recu',
      })),
      ...epargnes.filter(e => e.montant < 0).map(e => ({
        cle: e.id, date: e.date_epargne, montant: -e.montant, titre: 'Retour d’épargne',
        signe: '+', ton: 'entree', icone: refreshOutline, type: 'retour',
      })),
    ]
  }

  return epargnes.map(e => ({
    cle: e.id, date: e.date_epargne, montant: Math.abs(e.montant),
    titre: e.montant > 0 ? 'Mise de côté' : 'Retrait',
    signe: e.montant > 0 ? '+' : '−',
    ton: e.montant > 0 ? 'mise' : 'sortie',
    icone: e.montant > 0 ? walletOutline : refreshOutline,
    type: e.montant > 0 ? 'depot' : 'retrait',
  }))
})

// « Aujourd’hui », « Hier · 2 déc. », puis « lun. 30 nov. »
function nomDuJour (date) {
  const hier = new Date()
  hier.setDate(hier.getDate() - 1)
  const jour = new Date(`${date}T12:00:00`)
  const court = jour.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  if (date === iso(new Date())) return 'Aujourd’hui'
  if (date === iso(hier)) return `Hier · ${court}`
  return jour.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
}

// Les lignes regroupées par jour, du plus récent au plus ancien
const jours = computed(() => {
  const groupes = new Map()
  for (const ligne of [...lignes.value].sort((a, b) => b.date.localeCompare(a.date))) {
    if (!groupes.has(ligne.date)) groupes.set(ligne.date, [])
    groupes.get(ligne.date).push(ligne)
  }
  return [...groupes].map(([date, liste]) => ({ date, nom: nomDuJour(date), liste }))
})

async function charger () {
  erreur.value = ''
  try {
    compte.value = await chargerCompte()
  } catch (error) {
    console.error('Chargement de l’historique impossible :', error)
    erreur.value = 'Impossible de charger l’historique. Réessayez.'
  }
}

async function executer (action) {
  erreur.value = ''
  try {
    await action()
    await charger()
  } catch (error) {
    erreur.value = error.message
  }
}

async function confirmer (message, bouton, action) {
  const alerte = await alertController.create({
    header: 'Confirmer',
    message,
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: bouton, handler: () => { executer(action) } },
    ],
  })
  await alerte.present()
}

// Modification d'une dépense (formulaire complet)
const depenseModifiee = ref(null)
const erreurModif = ref('')

async function modifierLaDepense (saisie) {
  erreurModif.value = ''
  try {
    await modifierDepenseControlee(depenseModifiee.value, saisie)
    depenseModifiee.value = null
    await charger()
  } catch (error) {
    erreurModif.value = error.message
  }
}

// Modification d'une somme reçue ou mise de côté (montant seul)
const ligneModifiee = ref(null)
const montantModifie = ref('')

async function enregistrerLigne () {
  erreurModif.value = ''
  const type = ligneModifiee.value.type === 'recu' ? 'recu' : 'epargne'
  try {
    await modifierMouvement(type, ligneModifiee.value, montantModifie.value)
    ligneModifiee.value = null
    await charger()
  } catch (error) {
    erreurModif.value = error.message
  }
}

function ouvrirModification (ligne) {
  erreurModif.value = ''
  if (ligne.type === 'depense') {
    depenseModifiee.value = ligne.source
  } else {
    montantModifie.value = String(ligne.montant)
    ligneModifiee.value = ligne
  }
}

// Le menu « ⋮ » propose les actions selon le type de ligne
async function ouvrirMenu (ligne) {
  const boutons = []
  const modifier = { text: 'Modifier', handler: () => ouvrirModification(ligne) }

  if (ligne.type === 'depense') {
    boutons.push(modifier, {
      text: 'Supprimer',
      role: 'destructive',
      handler: () => { confirmer('Supprimer cette dépense ?', 'Supprimer', () => supprimerDepense(ligne.cle)) },
    })
  } else if (ligne.type === 'recu') {
    boutons.push(modifier, {
      text: 'Supprimer',
      role: 'destructive',
      handler: () => { confirmer('Supprimer cette somme reçue ?', 'Supprimer', () => supprimerMouvement('recu', ligne)) },
    })
  } else if (ligne.type === 'depot') {
    boutons.push(modifier, {
      text: 'Remettre dans le solde',
      handler: () => { confirmer(`Remettre ${ar(ligne.montant)} dans le solde ?`, 'Remettre', () => retirerEpargne(ligne.montant)) },
    })
  } else {
    boutons.push({
      text: 'Annuler ce retrait',
      role: 'destructive',
      handler: () => {
        confirmer('Annuler ce retrait ?', 'Oui', () =>
          supprimerMouvement('epargne', { cle: ligne.cle, montant: -ligne.montant }))
      },
    })
  }

  boutons.push({ text: 'Fermer', role: 'cancel' })
  const menu = await actionSheetController.create({ header: ligne.titre, buttons: boutons })
  await menu.present()
}

onMounted(charger)
</script>

<template>
  <ion-page>
    <ion-content>
      <div class="entete">
        <h1 class="salut">Historique</h1>
      </div>

      <div class="filtres">
        <button
          v-for="f in filtres"
          :key="f.id"
          class="filtre"
          :class="{ actif: filtre === f.id }"
          type="button"
          @click="filtre = f.id"
        >
          {{ f.nom }}
        </button>
      </div>

      <p v-if="!compte && !erreur" class="message">Chargement...</p>
      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
      <p v-if="compte && !jours.length" class="vide">Rien pour le moment.</p>

      <section v-for="jour in jours" :key="jour.date">
        <h2 class="jour">{{ jour.nom }}</h2>
        <div class="groupe">
          <div v-for="ligne in jour.liste" :key="ligne.cle" class="operation">
            <span class="rond" :class="{ neutre: ligne.icone === refreshOutline }">
              <ion-icon :icon="ligne.icone" />
            </span>
            <span class="texte">
              <b>{{ ligne.titre }}</b>
              <small v-if="ligne.detail">{{ ligne.detail }}</small>
            </span>
            <strong :class="ligne.ton">{{ ligne.signe }} {{ ar(ligne.montant) }}</strong>
            <button
              v-if="ligne.type !== 'retour'"
              class="menu"
              type="button"
              aria-label="Actions"
              @click="ouvrirMenu(ligne)"
            >
              <ion-icon :icon="ellipsisVertical" />
            </button>
            <span v-else class="menu"></span>
          </div>
        </div>
      </section>
    </ion-content>

    <ion-modal :is-open="depenseModifiee !== null" @didDismiss="depenseModifiee = null">
      <ion-header class="entete-modale">
        <ion-toolbar>
          <ion-title>Modifier la dépense</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="depenseModifiee = null">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <ExpenseForm :depense="depenseModifiee" @save="modifierLaDepense" />
        <ion-note v-if="erreurModif" color="danger" class="erreur-depense">{{ erreurModif }}</ion-note>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="ligneModifiee !== null" @didDismiss="ligneModifiee = null">
      <ion-header class="entete-modale">
        <ion-toolbar>
          <ion-title>Modifier le montant</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="ligneModifiee = null">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content class="ion-padding">
        <ion-item class="champ" lines="none">
          <ion-input v-model="montantModifie" label="Montant (Ar)" label-placement="floating" type="number" inputmode="numeric" />
        </ion-item>
        <ion-note v-if="erreurModif" color="danger" class="erreur">{{ erreurModif }}</ion-note>
        <ion-button expand="block" @click="enregistrerLigne">Enregistrer</ion-button>
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<style scoped src="../style/historique.css"></style>