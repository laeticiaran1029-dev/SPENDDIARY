<script setup>
import { ref } from 'vue'
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonModal,
  IonNote,
  IonTitle,
  IonToolbar,
} from '@ionic/vue'
import { iso } from '../services/calculs.js'
import { ajouterDepenseControlee } from '../services/depensesControlees.js'
import ExpenseForm from '../components/ExpenseForm.vue'

defineProps({
  ouvert: { type: Boolean, default: false },
})

const emit = defineEmits(['update:ouvert', 'ajoutee'])

const erreur = ref('')

// Brouillon vide : tant que le formulaire reçoit une dépense, il ne vide pas
// ses champs. La saisie est donc conservée si la dépense est refusée.
const brouillon = { montant: '', categorie: '', date_depense: iso(new Date()), description: '' }

async function ajouter (saisie) {
  erreur.value = ''

  try {
    await ajouterDepenseControlee(saisie)
    emit('update:ouvert', false)
    emit('ajoutee')
  } catch (error) {
    erreur.value = error.message
  }
}
</script>

<template>
  <ion-modal
    :is-open="ouvert"
    @didPresent="erreur = ''"
    @didDismiss="emit('update:ouvert', false)"
  >
    <ion-header class="entete-modale">
      <ion-toolbar>
        <ion-title>Nouvelle dépense</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="emit('update:ouvert', false)">Fermer</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ExpenseForm :depense="brouillon" @save="ajouter" />
      <ion-note v-if="erreur" color="danger" class="erreur-depense">{{ erreur }}</ion-note>
    </ion-content>
  </ion-modal>
</template>
