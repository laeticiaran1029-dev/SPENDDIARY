<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonModal,
  IonNote,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { ajouterAuBudget, budgetDu } from '../services/budgets.js'
import { epargneParDefaut, iso, objectif, reste } from '../services/calculs.js'
import { depensesDu, total } from '../services/depenses.js'
import { totalEpargne } from '../services/epargne.js'
import { ar, couleurDe } from '../services/formats.js'
import { repartirReste, resteARepartirDu } from '../services/reports.js'

const props = defineProps({
  utilisateur: { type: Object, default: null },
})

const emit = defineEmits(['deconnexion'])

// Prénom affiché dans « Bonjour » : le nom Google, sinon le début de l'adresse e-mail
const prenom = computed(() => {
  const nom = props.utilisateur?.displayName?.trim().split(/\s+/)[0]
  const debutEmail = props.utilisateur?.email?.split('@')[0]
  const texte = nom || debutEmail || ''

  return texte.charAt(0).toUpperCase() + texte.slice(1)
})

const jour = iso(new Date())
const dateLongue = new Date().toLocaleDateString('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const budget = ref(null)
const depenses = ref([])
const epargne = ref(0)
const aRepartir = ref(0)
const chargement = ref(true)
const erreur = ref('')
const montantSaisi = ref('')
const envoi = ref(false)

const argentOuvert = ref(false)
const montantRecu = ref('')
const erreurArgent = ref('')
const envoiArgent = ref(false)

const resteOuvert = ref(false)
const report = ref('')
const epargneSaisie = ref('')
const erreurReste = ref('')
const envoiReste = ref(false)

// L'épargne est préremplie avec « reste à répartir − report »
watch(report, valeur => {
  epargneSaisie.value = String(epargneParDefaut(aRepartir.value, valeur))
})

// Le lendemain d'un report, le budget existe mais n'a pas encore de montant
const aBudget = computed(() => budget.value?.montant !== undefined)
const depense = computed(() => total(depenses.value))
const disponible = computed(() => (aBudget.value ? reste(budget.value, depense.value) : 0))
const objectifDuJour = computed(() => (aBudget.value ? objectif(budget.value.montant) : null))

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
    await ajouterAuBudget(jour, montantSaisi.value)
    montantSaisi.value = ''
    await charger()
  } catch (error) {
    erreur.value = error.message
  } finally {
    envoi.value = false
  }
}

function ouvrirArgent () {
  erreurArgent.value = ''
  montantRecu.value = ''
  argentOuvert.value = true
}

async function ajouterArgent () {
  erreurArgent.value = ''
  envoiArgent.value = true

  try {
    await ajouterAuBudget(jour, montantRecu.value)
    argentOuvert.value = false
    await charger()
  } catch (error) {
    erreurArgent.value = error.message
  } finally {
    envoiArgent.value = false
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
    <ion-content>
      <div class="entete">
        <div>
          <h1 class="salut">{{ prenom ? `Bonjour, ${prenom}` : 'Bonjour,' }}</h1>
          <p class="sous-titre">Gardez le contrôle de vos dépenses !</p>
        </div>
        <button class="lien-deconnexion" type="button" @click="emit('deconnexion')">
          Déconnexion
        </button>
      </div>

      <p class="date">{{ dateLongue }}</p>

      <p v-if="chargement" class="message">Chargement...</p>

      <template v-else>
        <section v-if="!aBudget" class="carte-saisie">
          <h2 class="titre-section">Budget du jour</h2>
          <p v-if="budget && budget.report_recu > 0" class="info">
            Report reçu : {{ ar(budget.report_recu) }}
          </p>
          <ion-item lines="none" class="champ">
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
        </section>

        <template v-else>
          <div class="titre-ligne">
            <h2 class="titre-section">Progression du jour</h2>
            <button class="bouton-pilule" type="button" @click="ouvrirArgent">+ Argent reçu</button>
          </div>
          <div class="tuiles">
            <div class="tuile bleue">
              <span>Budget</span>
              <strong>{{ ar(budget.montant) }}</strong>
              <small v-if="budget.report_recu > 0">dont report {{ ar(budget.report_recu) }}</small>
            </div>
            <div class="tuile rose">
              <span>Dépensé</span>
              <strong>{{ ar(depense) }}</strong>
            </div>
            <div class="tuile verte">
              <span>Reste</span>
              <strong>{{ ar(disponible) }}</strong>
              <small v-if="aRepartir !== disponible">à répartir {{ ar(aRepartir) }}</small>
            </div>
            <button class="tuile-plus" type="button" :disabled="aRepartir <= 0" @click="ouvrirReste">
              <span class="rond">+</span>
              Gérer le reste
            </button>
          </div>

          <div class="objectifs">
            <div class="mini">
              <span>Objectif du jour</span>
              <strong>{{ objectifDuJour === null ? '—' : ar(objectifDuJour) }}</strong>
              <small>10 % du budget</small>
            </div>
            <div class="mini">
              <span>Épargne réelle</span>
              <strong>{{ ar(epargne) }}</strong>
              <small>Déjà mis de côté</small>
            </div>
          </div>
        </template>

        <h2 class="titre-section">Dépenses du jour</h2>
        <ul v-if="depenses.length > 0" class="taches">
          <li v-for="element in depenses" :key="element.id" class="tache">
            <span class="point" :style="{ background: couleurDe(element.categorie) }"></span>
            <div class="tache-texte">
              <span class="tache-titre">{{ element.categorie }}</span>
              <span v-if="element.description" class="tache-desc">{{ element.description }}</span>
            </div>
            <span class="tache-montant">{{ ar(element.montant) }}</span>
          </li>
        </ul>
        <p v-else class="vide">Aucune dépense pour le moment.</p>
      </template>

      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
    </ion-content>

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
        <p class="info-reste">
          Budget actuel : <strong>{{ ar(budget?.montant ?? 0) }}</strong>
        </p>

        <ion-item class="champ" lines="none">
          <ion-input
            v-model="montantRecu"
            label="Montant reçu (Ar)"
            label-placement="floating"
            type="number"
            inputmode="numeric"
            placeholder="0"
          />
        </ion-item>

        <ion-note v-if="erreurArgent" color="danger" class="erreur-argent">
          {{ erreurArgent }}
        </ion-note>

        <ion-button expand="block" class="ion-margin-top" :disabled="envoiArgent" @click="ajouterArgent">
          {{ envoiArgent ? 'Enregistrement...' : 'Ajouter au budget' }}
        </ion-button>
      </ion-content>
    </ion-modal>

    <ion-modal :is-open="resteOuvert" @didDismiss="resteOuvert = false">
      <ion-header class="entete-modale">
        <ion-toolbar>
          <ion-title>Gérer le reste</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="resteOuvert = false">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content class="ion-padding">
        <p class="info-reste">Reste à répartir : <strong>{{ ar(aRepartir) }}</strong></p>

        <ion-item class="champ" lines="none">
          <ion-input
            v-model="report"
            label="À reporter demain (Ar)"
            label-placement="floating"
            type="number"
            inputmode="numeric"
            placeholder="0"
          />
        </ion-item>
        <ion-item class="champ" lines="none">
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
