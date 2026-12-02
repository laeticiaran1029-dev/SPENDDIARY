<script setup>
import { computed, onMounted, ref } from 'vue'
import { IonContent, IonNote, IonPage } from '@ionic/vue'
import { budgetsSemaine } from '../services/budgets.js'
import {
  epargneReelleSemaine,
  iso,
  objectifHebdomadaire,
  semaine,
} from '../services/calculs.js'
import { historiqueEpargne } from '../services/epargne.js'
import { ar, jourLong } from '../services/formats.js'

const { lundi, dimanche } = semaine(iso(new Date()))

const versements = ref([])
const objectifSemaine = ref(0)
const chargement = ref(true)
const erreur = ref('')

const totalGeneral = computed(() =>
  versements.value.reduce((somme, versement) => somme + versement.montant, 0),
)
const reelleSemaine = computed(() => epargneReelleSemaine(versements.value, lundi, dimanche))
const pourcentage = computed(() =>
  objectifSemaine.value > 0
    ? Math.min(100, Math.round((reelleSemaine.value * 100) / objectifSemaine.value))
    : 0,
)

async function charger () {
  try {
    versements.value = await historiqueEpargne()
    objectifSemaine.value = objectifHebdomadaire(await budgetsSemaine(lundi, dimanche))
  } catch (error) {
    console.error('Chargement de l’épargne impossible :', error)
    erreur.value = 'Impossible de charger l’épargne. Réessayez.'
  } finally {
    chargement.value = false
  }
}

onMounted(charger)
</script>

<template>
  <ion-page>
    <ion-content>
      <div class="entete">
        <div>
          <h1 class="salut">Épargne</h1>
          <p class="sous-titre">Visez 10 % de votre budget chaque jour</p>
        </div>
      </div>

      <p v-if="chargement" class="message">Chargement...</p>

      <template v-else>
        <div class="objectifs">
          <div class="mini">
            <span>Épargne totale</span>
            <strong>{{ ar(totalGeneral) }}</strong>
            <small>Depuis le début</small>
          </div>
          <div class="mini">
            <span>Cette semaine</span>
            <strong>{{ ar(reelleSemaine) }}</strong>
            <small>sur {{ ar(objectifSemaine) }} visés</small>
          </div>
        </div>

        <h2 class="titre-section">Objectif de la semaine</h2>
        <div
          class="progression"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="pourcentage"
        >
          <div class="progression-barre" :style="{ width: pourcentage + '%' }"></div>
        </div>
        <p class="progression-texte">
          {{
            objectifSemaine > 0
              ? `${pourcentage} % de l’objectif atteint`
              : 'Saisissez un budget pour fixer un objectif.'
          }}
        </p>

        <h2 class="titre-section">Versements</h2>
        <ul v-if="versements.length > 0" class="taches">
          <li v-for="versement in versements" :key="versement.id" class="tache">
            <span class="point verte"></span>
            <div class="tache-texte">
              <span class="tache-titre">{{ jourLong(versement.date_epargne) }}</span>
            </div>
            <span class="tache-montant">+ {{ ar(versement.montant) }}</span>
          </li>
        </ul>
        <p v-else class="vide">Aucune épargne pour le moment.</p>
      </template>

      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
    </ion-content>
  </ion-page>
</template>

<style scoped src="../style/epargne.css"></style>
