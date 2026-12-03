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
      <div class="entete">
        <h1 class="salut">{{ prenom ? `Bonjour, ${prenom}` : 'Bonjour,' }}</h1>
        <button class="lien-deconnexion" type="button" @click="emit('deconnexion')">
          Déconnexion
        </button>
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
