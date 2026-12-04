<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonInput, IonItem, IonModal,
  IonNote, IonPage, IonTitle, IonToolbar,
} from '@ionic/vue'
import ExpenseHistory from '../components/ExpenseHistory.vue'
import { ajouterAuBudget } from '../services/budgets.js'
import { iso } from '../services/calculs.js'
import { chargerCompte } from '../services/compte.js'
import { supprimerDepense } from '../services/depenses.js'
import { ar } from '../services/formats.js'
import AjoutDepense from './AjoutDepense.vue'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/800.css'

const props = defineProps({
  utilisateur: { type: Object, default: null },
})
const emit = defineEmits(['deconnexion'])

const prenom = computed(() => {
  const nom = props.utilisateur?.displayName?.trim().split(/\s+/)[0]
  const texte = nom || props.utilisateur?.email?.split('@')[0] || ''
  return texte.charAt(0).toUpperCase() + texte.slice(1)
})

const jour = iso(new Date())
const dateDuJour = new Date().toLocaleDateString('fr-FR', {
  weekday: 'long', day: 'numeric', month: 'long',
})
const compte = ref(null)
const erreur = ref('')

const depensesDuJour = computed(() =>
  compte.value?.depenses.filter(d => d.date_depense === jour) ?? [])

const depenseOuverte = ref(false)
const aModifier = ref(null)
const argentOuvert = ref(false)
const montantRecu = ref('')
const erreurArgent = ref('')
const envoi = ref(false)

async function charger () {
  erreur.value = ''
  try {
    compte.value = await chargerCompte()
  } catch (error) {
    console.error('Chargement de l’accueil impossible :', error)
    erreur.value = 'Impossible de charger les données. Réessayez.'
  }
}

function ouvrirDepense (id = null) {
  aModifier.value = compte.value?.depenses.find(d => d.id === id) ?? null
  depenseOuverte.value = true
}

function ouvrirArgent () {
  montantRecu.value = ''
  erreurArgent.value = ''
  argentOuvert.value = true
}

async function ajouterArgent () {
  erreurArgent.value = ''
  envoi.value = true
  try {
    await ajouterAuBudget(jour, montantRecu.value)
    argentOuvert.value = false
    await charger()
  } catch (error) {
    erreurArgent.value = error.message
  } finally {
    envoi.value = false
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

onMounted(charger)
</script>

<template>
  <ion-page>
    <ion-content>
     <header class="haut">
  <div class="marque">
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 12V4l3 2 3-2 3 2 3-2v8" fill="#fff" stroke="#1b1b1b" stroke-width="2" stroke-linejoin="round" />
      <rect x="3" y="11" width="25" height="18" rx="5" fill="#ffd600" stroke="#1b1b1b" stroke-width="2" />
      <rect x="19" y="17" width="11" height="7" rx="3.5" fill="#1b1b1b" />
      <circle cx="23" cy="20.5" r="1.5" fill="#ffd600" />
    </svg>
    <span>Spend<b>Diary</b></span>
  </div>
  <button class="bouton-sortie" type="button" aria-label="Déconnexion" @click="emit('deconnexion')">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 4H5v16h4M15 8l4 4-4 4M19 12H9" />
    </svg>
  </button>
</header>

<div class="bonjour">
  <p>{{ dateDuJour }}</p>
  <h1>Bonjour, <strong>{{ prenom }}</strong></h1>
</div>

      <p v-if="!compte && !erreur" class="message">Chargement...</p>

      <template v-if="compte">
        <section class="solde">
          <span>Solde disponible</span>
          <strong>{{ ar(compte.reste) }}</strong>
        </section>

        <div class="actions">
          <button class="action principale" type="button" @click="ouvrirArgent">
            + Argent reçu
          </button>
          <button class="action" type="button" @click="ouvrirDepense()">− Dépense</button>
        </div>

        <h2 class="titre-section">Dépenses d’aujourd’hui</h2>
        <ExpenseHistory :depenses="depensesDuJour" @edit="ouvrirDepense" @delete="supprimer" />
      </template>

      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
    </ion-content>

    <AjoutDepense v-model:ouvert="depenseOuverte" :depense="aModifier" @enregistree="charger" />

    <ion-modal :is-open="argentOuvert" @didDismiss="argentOuvert = false">
      <ion-header class="entete-modale">
        <ion-toolbar>
          <ion-title>Argent reçu</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="argentOuvert = false">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content class="ion-padding">
        <ion-item class="champ" lines="none">
          <ion-input
            v-model="montantRecu"
            label="Montant (Ar)"
            label-placement="floating"
            type="number"
            inputmode="numeric"
          />
        </ion-item>
        <ion-note v-if="erreurArgent" color="danger" class="erreur-argent">{{ erreurArgent }}</ion-note>
        <ion-button expand="block" :disabled="envoi" @click="ajouterArgent">Ajouter</ion-button>
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<style scoped src="../style/dashboard.css"></style>
