<script setup>
import { computed, onMounted, ref } from 'vue'
import { IonContent, IonNote, IonPage } from '@ionic/vue'
import { budgetsSemaine } from '../services/budgets.js'
import {
  epargneReelleSemaine,
  iso,
  lendemain,
  objectifHebdomadaire,
  semaine,
} from '../services/calculs.js'
import { historique, total } from '../services/depenses.js'
import { historiqueEpargne } from '../services/epargne.js'
import { ar, jourCourt, jourLong } from '../services/formats.js'

const aujourdhui = iso(new Date())
const { lundi, dimanche } = semaine(aujourdhui)

// Les 7 jours de la semaine, du lundi au dimanche
const joursSemaine = [lundi]
while (joursSemaine.length < 7) joursSemaine.push(lendemain(joursSemaine[joursSemaine.length - 1]))

const budgets = ref([])
const depensesSemaine = ref([])
const epargnes = ref([])
const chargement = ref(true)
const erreur = ref('')

const budgetTotal = computed(() =>
  budgets.value
    .filter(element => element.montant !== undefined)
    .reduce((somme, element) => somme + element.montant, 0),
)
const depenseTotale = computed(() => total(depensesSemaine.value))
const objectifSemaine = computed(() => objectifHebdomadaire(budgets.value))
const epargneSemaine = computed(() => epargneReelleSemaine(epargnes.value, lundi, dimanche))
const solde = computed(() => budgetTotal.value - depenseTotale.value)

const lignes = computed(() =>
  joursSemaine.map(date => {
    const budget = budgets.value.find(element => element.date_budget === date)
    const depense = total(depensesSemaine.value.filter(element => element.date_depense === date))

    return { date, budget: budget?.montant ?? null, depense }
  }),
)
const plusGrand = computed(() =>
  Math.max(1, ...lignes.value.map(ligne => Math.max(ligne.depense, ligne.budget ?? 0))),
)

async function charger () {
  try {
    budgets.value = await budgetsSemaine(lundi, dimanche)
    const toutes = await historique()
    depensesSemaine.value = toutes.filter(
      element => element.date_depense >= lundi && element.date_depense <= dimanche,
    )
    epargnes.value = await historiqueEpargne()
  } catch (error) {
    console.error('Chargement du bilan impossible :', error)
    erreur.value = 'Impossible de charger le bilan. Réessayez.'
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
          <h1 class="salut">Bilan de la semaine</h1>
          <p class="sous-titre">du {{ jourLong(lundi) }} au {{ jourLong(dimanche) }}</p>
        </div>
      </div>

      <p v-if="chargement" class="message">Chargement...</p>

      <template v-else>
        <h2 class="titre-section">Cette semaine</h2>
        <div class="tuiles">
          <div class="tuile bleue">
            <span>Budgets</span>
            <strong>{{ ar(budgetTotal) }}</strong>
          </div>
          <div class="tuile rose">
            <span>Dépensé</span>
            <strong>{{ ar(depenseTotale) }}</strong>
          </div>
          <div class="tuile verte">
            <span>Épargne</span>
            <strong>{{ ar(epargneSemaine) }}</strong>
          </div>
        </div>

        <div class="objectifs">
          <div class="mini">
            <span>Objectif d’épargne</span>
            <strong>{{ ar(objectifSemaine) }}</strong>
            <small>10 % des budgets</small>
          </div>
          <div class="mini">
            <span>Solde de la semaine</span>
            <strong>{{ ar(solde) }}</strong>
            <small>budgets − dépenses</small>
          </div>
        </div>

        <h2 class="titre-section">Évolution quotidienne</h2>
        <ul class="jours">
          <li
            v-for="ligne in lignes"
            :key="ligne.date"
            class="jour"
            :class="{ aujourdhui: ligne.date === aujourdhui }"
          >
            <span class="jour-nom">{{ jourCourt(ligne.date) }}</span>
            <div class="jour-barre">
              <div
                class="jour-remplissage"
                :style="{ width: (ligne.depense * 100) / plusGrand + '%' }"
              ></div>
            </div>
            <span class="jour-montant">
              {{ ar(ligne.depense) }}
              <small>budget {{ ligne.budget === null ? '—' : ar(ligne.budget) }}</small>
            </span>
          </li>
        </ul>
      </template>

      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
    </ion-content>
  </ion-page>
</template>

<style scoped src="../style/bilan.css"></style>
