<template>
  <ion-app>
    <ion-content>
      <h2 class="ion-padding">Test de l'historique</h2>
      
      <!-- On passe les fausses dépenses au composant -->
      <ExpenseHistory 
        :depenses="faussesDepenses" 
        @edit="modifierDepense" 
        @delete="supprimerDepense" 
      />
      
    </ion-content>
  </ion-app>
</template>

<script setup>
import { ref } from 'vue'
import { IonApp, IonContent } from '@ionic/vue'
import ExpenseHistory from './components/ExpenseHistory.vue'

// On crée une fausse liste (exactement au format de Maeva)
const faussesDepenses = ref([
  { id: '1', montant: 12000, description: 'Déjeuner', categorie: 'Alimentation', date_depense: '2026-12-01' },
  { id: '2', montant: 5000, description: 'Taxi', categorie: 'Transport', date_depense: '2026-12-02' },
  { id: '3', montant: 25000, description: 'Achat de livre', categorie: 'Études', date_depense: '2026-11-30' }
])

// On écoute les événements
function modifierDepense(id) {
  alert('Le parent veut modifier la dépense avec l\'id : ' + id)
}

function supprimerDepense(id) {
  alert('Le parent veut supprimer la dépense avec l\'id : ' + id)
  // Pour l'exercice, on l'enlève de la liste visuelle
  faussesDepenses.value = faussesDepenses.value.filter(d => d.id !== id)
}
</script>