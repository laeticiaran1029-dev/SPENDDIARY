<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonModal,
  IonNote,
  IonPage,
  IonTitle,
  IonToolbar,
  
} from '@ionic/vue'
import { budgetDu, enregistrerBudget } from '../services/budgets.js'
import { epargneParDefaut, iso, objectif, reste } from '../services/calculs.js'
import { depensesDu, total } from '../services/depenses.js'
import { totalEpargne } from '../services/epargne.js'
import { repartirReste, resteARepartirDu } from '../services/reports.js'
import { ajouterDepenseControlee } from '../services/depensesControlees.js'
import ExpenseForm from '../components/ExpenseForm.vue'

const epargne = ref(0)
const aRepartir = ref(0)
const resteOuvert = ref(false)
const report = ref('')
const epargneSaisie = ref('')
const erreurReste = ref('')
const envoiReste = ref(false)

// L'épargne est préremplie avec « reste à répartir − report »
watch(report, valeur => {
  epargneSaisie.value = String(epargneParDefaut(aRepartir.value, valeur))
})
const emit = defineEmits(['deconnexion'])

const jour = iso(new Date())
const dateLongue = new Date().toLocaleDateString('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const budget = ref(null)
const depenses = ref([])
const chargement = ref(true)
const erreur = ref('')
const montantSaisi = ref('')
const envoi = ref(false)

const depenseOuverte = ref(false)
const erreurDepense = ref('')
// Brouillon vide : tant que le formulaire reçoit une dépense, il ne vide pas
// ses champs. La saisie est donc conservée si la dépense est refusée.
const brouillon = { montant: '', categorie: '', date_depense: jour, description: '' }

// Le lendemain d'un report, le budget existe mais n'a pas encore de montant
const aBudget = computed(() => budget.value?.montant !== undefined)
const depense = computed(() => total(depenses.value))
const disponible = computed(() => (aBudget.value ? reste(budget.value, depense.value) : 0))
const objectifDuJour = computed(() => (aBudget.value ? objectif(budget.value.montant) : null))

const ar = montant => `${montant.toLocaleString('fr-FR')} Ar`

async function charger () {
  erreur.value = ''

  try {
    budget.value = await budgetDu(jour)
    depenses.value = await depensesDu(jour)
        epargne.value = await totalEpargne()
        aRepartir.value = await resteARepartirDu(jour)
  } catch (error) {
    console.error('Chargement du Dashboard impossible :', error)
    erreur.value = 'Impossible de charger les données. Réessayez.'
  } finally {
    chargement.value = false
  }
}

async function enregistrer () {
  erreur.value = ''
  envoi.value = true

  try {
    await enregistrerBudget(jour, montantSaisi.value)
    montantSaisi.value = ''
    await charger()
  } catch (error) {
    erreur.value = error.message
  } finally {
    envoi.value = false
  }
}
function ouvrirDepense () {
  erreurDepense.value = ''
  depenseOuverte.value = true
}

async function ajouterDepenseDuJour (saisie) {
  erreurDepense.value = ''

  try {
    await ajouterDepenseControlee(saisie)
    depenseOuverte.value = false
    await charger()
  } catch (error) {
    erreurDepense.value = error.message
  }
}
function ouvrirReste () {
  erreurReste.value = ''
  report.value = ''
  epargneSaisie.value = String(aRepartir.value)
  resteOuvert.value = true
}

async function repartir () {
  erreurReste.value = ''
  envoiReste.value = true

  try {
    await repartirReste(jour, Number(report.value || 0), Number(epargneSaisie.value || 0))
    resteOuvert.value = false
    await charger()
  } catch (error) {
    erreurReste.value = error.message
  } finally {
    envoiReste.value = false
  }
}
onMounted(charger)
</script>

<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>SpendDiary</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="emit('deconnexion')">Déconnexion</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <p class="date">{{ dateLongue }}</p>

      <p v-if="chargement">Chargement...</p>

      <template v-else>
        <ion-card v-if="!aBudget">
          <ion-card-header>
            <ion-card-title>Budget du jour</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <p v-if="budget && budget.report_recu > 0">
              Report reçu : {{ ar(budget.report_recu) }}
            </p>
            <ion-item>
              <ion-input
                v-model="montantSaisi"
                label="Montant (Ar)"
                label-placement="floating"
                type="number"
                inputmode="numeric"
              />
            </ion-item>
            <ion-button expand="block" :disabled="envoi" @click="enregistrer">
              Enregistrer
            </ion-button>
          </ion-card-content>
        </ion-card>

        <ion-card v-else>
          <ion-card-header>
            <ion-card-title>Aujourd’hui</ion-card-title>
          </ion-card-header>
          <ion-card-content>
            <ion-item lines="none">
              <ion-label>Budget</ion-label>
              <ion-note slot="end">{{ ar(budget.montant) }}</ion-note>
            </ion-item>
            <ion-item v-if="budget.report_recu > 0" lines="none">
              <ion-label>Report reçu</ion-label>
              <ion-note slot="end">{{ ar(budget.report_recu) }}</ion-note>
            </ion-item>
            <ion-item lines="none">
              <ion-label>Dépensé</ion-label>
              <ion-note slot="end">{{ ar(depense) }}</ion-note>
            </ion-item>
            <ion-item lines="none">
              <ion-label><strong>Reste</strong></ion-label>
              <ion-note slot="end" class="reste">{{ ar(disponible) }}</ion-note>

            </ion-item>
            <ion-item v-if="aRepartir !== disponible" lines="none">
              <ion-label>Reste à répartir</ion-label>
              <ion-note slot="end">{{ ar(aRepartir) }}</ion-note>
            </ion-item>
          </ion-card-content>
        </ion-card>

        <div class="cartes">
          <ion-card>
            <ion-card-header>
              <ion-card-subtitle>Objectif du jour</ion-card-subtitle>
              <ion-card-title>
                {{ objectifDuJour === null ? '—' : ar(objectifDuJour) }}
              </ion-card-title>
            </ion-card-header>
            <ion-card-content>10 % du budget</ion-card-content>
          </ion-card>

          <ion-card>
            <ion-card-header>
              <ion-card-subtitle>Épargne réelle</ion-card-subtitle>
              <ion-card-title>{{ ar(epargne) }}</ion-card-title>
            </ion-card-header>
            <ion-card-content>Déjà mis de côté</ion-card-content>
          </ion-card>
        </div>
      
        <ion-button
          expand="block"
          fill="outline"
          class="bouton-reste"
          :disabled="aRepartir <= 0"
          @click="ouvrirReste"
        >
          Gérer le reste
        </ion-button>

        <ion-list :inset="true">
          <ion-list-header>
            <ion-label>Dépenses du jour</ion-label>
          </ion-list-header>

          <ion-item v-for="element in depenses" :key="element.id">
            <ion-label>
              <h2>{{ element.categorie }}</h2>
              <p v-if="element.description">{{ element.description }}</p>
            </ion-label>
            <ion-note slot="end" class="montant">{{ ar(element.montant) }}</ion-note>
          </ion-item>

          <ion-item v-if="depenses.length === 0" lines="none">
            <ion-label color="medium">Aucune dépense pour le moment.</ion-label>
          </ion-item>
        </ion-list>
      </template>
      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button aria-label="Ajouter une dépense" @click="ouvrirDepense">+</ion-fab-button>
      </ion-fab>
    </ion-content>

    <ion-modal :is-open="depenseOuverte" @didDismiss="depenseOuverte = false">
      <ion-header>
        <ion-toolbar>
          <ion-title>Nouvelle dépense</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="depenseOuverte = false">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content>
        <ExpenseForm :depense="brouillon" @save="ajouterDepenseDuJour" />
        <ion-note v-if="erreurDepense" color="danger" class="erreur-depense">
          {{ erreurDepense }}
        </ion-note>
      </ion-content>
    </ion-modal>
    
    <ion-modal :is-open="resteOuvert" @didDismiss="resteOuvert = false">
      <ion-header>
        <ion-toolbar>
          <ion-title>Gérer le reste</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="resteOuvert = false">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content class="ion-padding">
        <p>Reste à répartir : <strong>{{ ar(aRepartir) }}</strong></p>

        <ion-item>
          <ion-input
            v-model="report"
            label="À reporter demain (Ar)"
            label-placement="floating"
            type="number"
            inputmode="numeric"
            placeholder="0"
          />
        </ion-item>
        <ion-item>
          <ion-input
            v-model="epargneSaisie"
            label="À épargner (Ar)"
            label-placement="floating"
            type="number"
            inputmode="numeric"
            placeholder="0"
          />
        </ion-item>

        <ion-note v-if="erreurReste" color="danger" class="erreur-reste">
          {{ erreurReste }}
        </ion-note>

        <ion-button expand="block" class="ion-margin-top" :disabled="envoiReste" @click="repartir">
          {{ envoiReste ? 'Enregistrement...' : 'Valider' }}
        </ion-button>
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<style scoped src="../style/dashboard.css"></style>