<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonItem, IonModal,
  IonNote, IonPage, IonTitle, IonToast, IonToolbar,
} from '@ionic/vue'
import { createOutline } from 'ionicons/icons'
import { iso, semaine } from '../services/calculs.js'
import { chargerCompte, enregistrerObjectif, epargner, objectifDeSemaine, retirerEpargne, supprimerObjectif } from '../services/compte.js'
import { ar } from '../services/formats.js'
import { planSemaine } from '../services/plan.js'

const aujourdhui = iso(new Date())
const { lundi, dimanche } = semaine(aujourdhui)
const court = date => new Date(`${date}T12:00:00`)
  .toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace('.', '')

const compte = ref(null)
const objectif = ref(0)
const erreur = ref('')

const plan = computed(() => planSemaine(objectif.value, compte.value?.epargnes ?? [], aujourdhui))

const totalSemaine = (liste, champ) => liste
  .filter(e => e[champ] >= lundi && e[champ] <= dimanche)
  .reduce((total, e) => total + (e.montant ?? 0), 0)

const cetteSemaine = computed(() => ({
  recu: totalSemaine(compte.value.budgets, 'date_budget'),
  depense: totalSemaine(compte.value.depenses, 'date_depense'),
}))

// Une seule fenêtre : « objectif » ou « epargne »
const fenetre = ref('')
const saisie = ref('')
const erreurSaisie = ref('')
const envoi = ref(false)
const messageEnvoi = ref('')

async function charger () {
  erreur.value = ''
  try {
    compte.value = await chargerCompte()
    objectif.value = await objectifDeSemaine(lundi)
  } catch (error) {
    console.error('Chargement du bilan impossible :', error)
    erreur.value = error.code === 'permission-denied'
      ? 'Accès refusé : publiez les nouvelles règles Firestore.'
      : 'Impossible de charger le bilan. Réessayez.'
  }
}

function ouvrir (nom) {
  let conseil = 0
  if (nom === 'objectif') conseil = objectif.value
  if (nom === 'epargne') conseil = Math.min(plan.value.aujourdhui, Math.max(compte.value.reste, 0))
  saisie.value = conseil > 0 ? String(conseil) : ''
  erreurSaisie.value = ''
  fenetre.value = nom
}

async function valider () {
  erreurSaisie.value = ''
  envoi.value = true
  try {
    if (fenetre.value === 'objectif') await enregistrerObjectif(lundi, saisie.value)
      else if (fenetre.value === 'retrait') await retirerEpargne(saisie.value)
      else {
      await epargner(saisie.value, aujourdhui)
      messageEnvoi.value = 'Épargne envoyée'
    }
    fenetre.value = ''
    await charger()
  } catch (error) {
    erreurSaisie.value = error.message
  } finally {
    envoi.value = false
  }
}

async function supprimer () {
  erreurSaisie.value = ''
  envoi.value = true
  try {
    await supprimerObjectif(lundi)
    fenetre.value = ''
    await charger()
  } catch (error) {
    erreurSaisie.value = error.message
  } finally {
    envoi.value = false
  }
}
onMounted(charger)
</script>

<template>
  <ion-page>
    <ion-content>
      <div class="entete tete-bilan">
        <h1 class="salut">Bilan</h1>
        <span class="periode">{{ court(lundi) }} – {{ court(dimanche) }}</span>
      </div>

      <p v-if="!compte && !erreur" class="message">Chargement...</p>
      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>

  <template v-if="compte">
                <section class="carte argent">
          <span>Mon argent</span>
          <strong class="total">{{ ar(compte.reste + compte.epargne) }}</strong>
          <div class="parts">
            <div class="part disponible">
              <span>Disponible</span>
              <strong>{{ ar(compte.reste) }}</strong>
            </div>
            <div class="part">
              <span>Épargné</span>
              <strong>{{ ar(compte.epargne) }}</strong>
            </div>
          </div>
        </section>

        <section class="carte objectif">
          <div class="ligne">
            <h3>Objectif d’épargne</h3>
            <button class="crayon" type="button" aria-label="Modifier l’objectif" @click="ouvrir('objectif')">
              <ion-icon :icon="createOutline" />
            </button>
          </div>

          <div v-if="objectif" class="suivi">
            <div class="anneau">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle class="fond" cx="50" cy="50" r="42" />
                <circle
                  v-if="plan.pourcentage > 0"
                  class="avance"
                  cx="50"
                  cy="50"
                  r="42"
                  pathLength="100"
                  :stroke-dasharray="`${plan.pourcentage} 100`"
                />
              </svg>
              <b>{{ plan.pourcentage }}%</b>
            </div>
            <div>
              <p class="montant">{{ ar(plan.epargne) }}</p>
              <p class="cible">sur {{ ar(objectif) }}</p>
              <span class="badge">
                {{ plan.manquant ? `✦ Plus que ${ar(plan.manquant)}` : '✦ Objectif atteint !' }}
              </span>
            </div>
          </div>
          <p v-else class="cible">Aucun objectif. Touchez le crayon pour en fixer un.</p>

          <div class="boutons">
            <button class="bouton-jaune" type="button" @click="ouvrir('epargne')">+ Épargner</button>
            <button
              class="bouton-gris"
              type="button"
              :disabled="compte.epargne <= 0"
              @click="ouvrir('retrait')"
            >
              Retirer
            </button>
          </div>
        </section>

        <h2 class="rubrique">Cette semaine</h2>
        <div class="carte resume">
        <div class="ligne recu"><span>Reçu</span><strong>+ {{ ar(cetteSemaine.recu) }}</strong></div>
          <div class="ligne depense"><span>Dépensé</span><strong>− {{ ar(cetteSemaine.depense) }}</strong></div>
          <div class="ligne mis"><span>Épargné</span><strong>{{ ar(plan.epargne) }}</strong></div>
        </div>
      </template>
    </ion-content>

    <ion-modal :is-open="fenetre !== ''" @didDismiss="fenetre = ''">
      <ion-header class="entete-modale">
        <ion-toolbar>
    <ion-title>{{ { objectif: 'Objectif d’épargne', epargne: 'Épargner', retrait: 'Retirer de l’épargne' }[fenetre] }}</ion-title>
          <ion-buttons slot="end">
          <ion-button @click="fenetre = ''">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content class="ion-padding">
        <ion-item class="champ" lines="none">
          <ion-input
            v-model="saisie"
            label="Montant (Ar)"
            label-placement="floating"
            type="number"
            inputmode="numeric"
          />
        </ion-item>
        <ion-note v-if="erreurSaisie" color="danger" class="erreur">{{ erreurSaisie }}</ion-note>
        <ion-button expand="block" :disabled="envoi" @click="valider">Valider</ion-button>
        <ion-button
          v-if="fenetre === 'objectif' && objectif"
          expand="block"
          fill="clear"
          color="danger"
          :disabled="envoi"
          @click="supprimer"
        >
          Supprimer l’objectif
        </ion-button>
      </ion-content>
    </ion-modal>
    <ion-toast
      :is-open="messageEnvoi !== ''"
      :message="messageEnvoi"
      :duration="2000"
      position="top"
      color="success"
      @didDismiss="messageEnvoi = ''"
    />
  </ion-page>
</template>

<style scoped src="../style/bilan.css"></style>
