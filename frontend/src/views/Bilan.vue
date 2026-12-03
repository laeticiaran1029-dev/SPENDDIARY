<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonInput, IonItem, IonModal,
  IonNote, IonPage, IonTitle, IonToolbar,
} from '@ionic/vue'
import { iso, semaine } from '../services/calculs.js'
import { chargerCompte, enregistrerObjectif, epargner, objectifDeSemaine } from '../services/compte.js'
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
  const conseil = nom === 'objectif'
    ? objectif.value
    : Math.min(plan.value.aujourdhui, Math.max(compte.value.reste, 0))
  saisie.value = conseil > 0 ? String(conseil) : ''
  erreurSaisie.value = ''
  fenetre.value = nom
}

async function valider () {
  erreurSaisie.value = ''
  envoi.value = true
  try {
    if (fenetre.value === 'objectif') await enregistrerObjectif(lundi, saisie.value)
    else await epargner(saisie.value, aujourdhui)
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
        <h2 class="rubrique">Mon argent</h2>
        <div class="soldes">
          <div class="carte principale">
            <span>Disponible</span>
            <strong>{{ ar(compte.reste) }}</strong>
          </div>
          <div class="carte">
            <span>Épargne totale</span>
            <strong>{{ ar(compte.epargne) }}</strong>
          </div>
        </div>

        <section class="carte objectif">
          <div class="ligne">
            <h3>Objectif de la semaine</h3>
            <button v-if="objectif" class="modifier" type="button" @click="ouvrir('objectif')">
              Modifier
            </button>
          </div>

          <template v-if="objectif">
            <div class="ligne montants">
              <span><strong>{{ ar(plan.epargne) }}</strong> / {{ ar(objectif) }}</span>
              <span>{{ plan.pourcentage }} %</span>
            </div>
            <div class="progression"><div :style="{ width: plan.pourcentage + '%' }"></div></div>
            <p class="conseil">
              {{ plan.manquant
                ? plan.aujourdhui
                  ? `À mettre de côté aujourd’hui : ${ar(plan.aujourdhui)}`
                  : `Encore ${ar(plan.manquant)} à épargner cette semaine`
                : 'Objectif atteint, bravo !' }}
            </p>
            <button class="bouton-jaune" type="button" @click="ouvrir('epargne')">+ Épargner</button>
          </template>

          <template v-else>
            <p class="conseil">Combien voulez-vous épargner cette semaine ?</p>
            <button class="bouton-jaune" type="button" @click="ouvrir('objectif')">Fixer un objectif</button>
          </template>
        </section>

        <h2 class="rubrique">Cette semaine</h2>
        <div class="carte resume">
          <div class="ligne recu"><span>Reçu</span><strong>{{ ar(cetteSemaine.recu) }}</strong></div>
          <div class="ligne depense"><span>Dépensé</span><strong>{{ ar(cetteSemaine.depense) }}</strong></div>
          <div class="ligne mis"><span>Épargné</span><strong>{{ ar(plan.epargne) }}</strong></div>
        </div>
      </template>
    </ion-content>

    <ion-modal :is-open="fenetre !== ''" @didDismiss="fenetre = ''">
      <ion-header class="entete-modale">
        <ion-toolbar>
          <ion-title>{{ fenetre === 'objectif' ? 'Objectif de la semaine' : 'Épargner' }}</ion-title>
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
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<style scoped src="../style/bilan.css"></style>
