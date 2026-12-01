<template>
  <ion-app>
    <ion-content>
      <h2 class="ion-padding">Test du Formulaire</h2>
      
      <ExpenseForm @save="recevoirDepense" />
      
      <div class="ion-padding" style="background: #eee; margin-top: 20px;">
        <h3>Fivoahany en json :</h3>
        <pre>{{ depenseRecue }}</pre>
      </div>
    </ion-content>
  </ion-app>
</template>

<script setup>
import { ref } from 'vue'
import { IonApp, IonContent } from '@ionic/vue'
import ExpenseForm from './components/ExpenseForm.vue'

const depenseRecue = ref(null)

function recevoirDepense(depense) {
  console.log('Dépense reçue :', depense)
  depenseRecue.value = depense
}
</script>