<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonItem,
  IonModal, IonNote, IonPage, IonTitle, IonToolbar, alertController,IonLabel, IonList,
} from '@ionic/vue'
import ExpenseForm from '../components/ExpenseForm.vue'
import ExpenseHistory from '../components/ExpenseHistory.vue'
import { createOutline, returnUpBackOutline, trashOutline } from 'ionicons/icons'
import { chargerCompte, modifierMouvement, supprimerMouvement } from '../services/compte.js'
import { supprimerDepense } from '../services/depenses.js'
import { ar } from '../services/formats.js'
import { modifierDepenseControlee } from '../services/depensesControlees.js'

const depenses = ref([])
const budgets = ref([])
const epargnes = ref([])
const filtre = ref('depenses')
const filtres = [
  { id: 'depenses', nom: 'Dépenses' },
  { id: 'recu', nom: 'Reçu' },
  { id: 'epargne', nom: 'Épargne' },
]

// Les lignes « argent reçu » ou « épargne », de la plus récente à la plus ancienne
const lignes = computed(() => {
  const recu = filtre.value === 'recu'
  const champ = recu ? 'date_budget' : 'date_epargne'
  return [...(recu ? budgets.value : epargnes.value)]
    .sort((a, b) => b[champ].localeCompare(a[champ]))
    .map(e => ({ cle: e.id ?? e[champ], date: e[champ], montant: e.montant ?? 0 }))
})
const chargement = ref(true)
const erreur = ref('')
const aModifier = ref(null)
const erreurModif = ref('')

async function charger () {
  erreur.value = ''
  try {
        const compte = await chargerCompte()
    depenses.value = compte.depenses
    budgets.value = compte.budgets
    epargnes.value = compte.epargnes
  } catch (error) {
    console.error('Chargement de l’historique impossible :', error)
    erreur.value = 'Impossible de charger l’historique. Réessayez.'
  } finally {
    chargement.value = false
  }
}

function ouvrirModification (id) {
  erreurModif.value = ''
  aModifier.value = depenses.value.find(d => d.id === id) ?? null
}

async function modifier (saisie) {
  erreurModif.value = ''
  try {
    await modifierDepenseControlee(aModifier.value, saisie)
    aModifier.value = null
    await charger()
  } catch (error) {
    erreurModif.value = error.message
  }
}

async function supprimer (id) {
  try {
    await supprimerDepense(id)
    await charger()
  } catch (error) {
    console.error('Suppression impossible :', error)
    erreur.value = 'Impossible de supprimer la dépense. Réessayez.'
  }
}
const ligneModifiee = ref(null)
const montantModifie = ref('')

function ouvrirLigne (ligne) {
  erreurModif.value = ''
  montantModifie.value = String(ligne.montant)
  ligneModifiee.value = ligne
}

async function enregistrerLigne () {
  erreurModif.value = ''
  try {
    await modifierMouvement(filtre.value, ligneModifiee.value, montantModifie.value)
    ligneModifiee.value = null
    await charger()
  } catch (error) {
    erreurModif.value = error.message
  }
}

async function confirmerLigne (ligne) {
  const type = filtre.value
  const retour = type === 'epargne'
  const alerte = await alertController.create({
    header: retour ? 'Retour au solde' : 'Confirmer',
    message: retour
      ? `Remettre ${ar(ligne.montant)} dans votre solde disponible ?`
      : 'Voulez-vous vraiment supprimer cette ligne ?',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      {
        text: retour ? 'Remettre' : 'Supprimer',
        role: retour ? 'confirm' : 'destructive',
        handler: async () => {
          try {
            await supprimerMouvement(type, ligne)
            await charger()
          } catch (error) {
            erreur.value = error.message
          }
        },
      },
    ],
  })
  await alerte.present()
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

      <p v-if="chargement" class="message">Chargement...</p>
      <ExpenseHistory
        v-else-if="filtre === 'depenses'"
        :depenses="depenses"
        @edit="ouvrirModification"
        @delete="supprimer"
      />
      <p v-else-if="!lignes.length" class="vide">Rien pour le moment.</p>
            <div v-else class="ion-padding">
        <ion-list>
          <ion-item v-for="ligne in lignes" :key="ligne.cle" class="ligne-depense">
            <ion-label>
              <h2>{{ filtre === 'recu' ? 'Argent reçu' : 'Épargne' }}</h2>
              <p>{{ ligne.date }}</p>
            </ion-label>

            <strong slot="end" class="montant">{{ ar(ligne.montant) }}</strong>
            <ion-button
              slot="end"
              fill="clear"
              color="primary"
              aria-label="Modifier"
              @click="ouvrirLigne(ligne)"
            >
              <ion-icon slot="icon-only" :icon="createOutline" />
            </ion-button>
            <ion-button
              slot="end"
              fill="clear"
              :color="filtre === 'epargne' ? 'success' : 'danger'"
              :aria-label="filtre === 'epargne' ? 'Remettre dans le solde' : 'Supprimer'"
              @click="confirmerLigne(ligne)"
            >
              <ion-icon slot="icon-only" :icon="filtre === 'epargne' ? returnUpBackOutline : trashOutline" />
            </ion-button>
          </ion-item>
        </ion-list>
      </div>
      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
    </ion-content>

    <ion-modal :is-open="aModifier !== null" @didDismiss="aModifier = null">
      <ion-header class="entete-modale">
        <ion-toolbar>
          <ion-title>Modifier la dépense</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="aModifier = null">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content>
        <ExpenseForm :depense="aModifier" @save="modifier" />
        <ion-note v-if="erreurModif" color="danger" class="erreur-depense">
          {{ erreurModif }}
        </ion-note>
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