<script setup>
import { computed, onMounted, ref } from 'vue'
import { IonContent, IonNote, IonPage } from '@ionic/vue'
import { historique, total } from '../services/depenses.js'
import { ar, couleurDe, jourLong } from '../services/formats.js'

const depenses = ref([])
const chargement = ref(true)
const erreur = ref('')

// Les dépenses arrivent triées de la plus récente à la plus ancienne :
// on les regroupe par jour en gardant cet ordre.
const groupes = computed(() => {
  const parJour = new Map()

  for (const element of depenses.value) {
    if (!parJour.has(element.date_depense)) parJour.set(element.date_depense, [])
    parJour.get(element.date_depense).push(element)
  }

  return [...parJour].map(([date, liste]) => ({ date, liste, total: total(liste) }))
})

async function charger () {
  try {
    depenses.value = await historique()
  } catch (error) {
    console.error('Chargement de l’historique impossible :', error)
    erreur.value = 'Impossible de charger l’historique. Réessayez.'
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
          <h1 class="salut">Historique</h1>
          <p class="sous-titre">Toutes vos dépenses, de la plus récente à la plus ancienne</p>
        </div>
      </div>

      <p v-if="chargement" class="message">Chargement...</p>

      <template v-else>
        <p v-if="groupes.length === 0" class="vide">Aucune dépense enregistrée.</p>

        <section v-for="groupe in groupes" :key="groupe.date">
          <div class="titre-jour">
            <h2 class="titre-section">{{ jourLong(groupe.date) }}</h2>
            <span class="total-jour">{{ ar(groupe.total) }}</span>
          </div>

          <ul class="taches">
            <li v-for="element in groupe.liste" :key="element.id" class="tache">
              <span class="point" :style="{ background: couleurDe(element.categorie) }"></span>
              <div class="tache-texte">
                <span class="tache-titre">{{ element.categorie }}</span>
                <span v-if="element.description" class="tache-desc">{{ element.description }}</span>
              </div>
              <span class="tache-montant">{{ ar(element.montant) }}</span>
            </li>
          </ul>
        </section>
      </template>

      <ion-note v-if="erreur" color="danger" class="erreur">{{ erreur }}</ion-note>
    </ion-content>
  </ion-page>
</template>

<style scoped src="../style/historique.css"></style>
