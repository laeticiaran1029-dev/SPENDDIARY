<script setup>
import { computed, ref } from 'vue'
import {
  IonButton, IonButtons, IonContent, IonHeader, IonModal, IonNote, IonTitle, IonToolbar,
} from '@ionic/vue'
import { iso } from '../services/calculs.js'
import { ajouterDepenseControlee, modifierDepenseControlee } from '../services/depensesControlees.js'
import ExpenseForm from '../components/ExpenseForm.vue'

const props = defineProps({
  ouvert: { type: Boolean, default: false },
  // Dépense à modifier ; absente pour un ajout
  depense: { type: Object, default: null },
})

const emit = defineEmits(['update:ouvert', 'enregistree'])

const erreur = ref('')

// Brouillon vide : le formulaire garde ainsi la saisie si la dépense est refusée
const brouillon = { montant: '', categorie: '', date_depense: iso(new Date()), description: '' }
const valeurs = computed(() => props.depense ?? brouillon)

async function enregistrer (saisie) {
  erreur.value = ''

  try {
    if (props.depense) await modifierDepenseControlee(props.depense, saisie)
    else await ajouterDepenseControlee(saisie)
    emit('update:ouvert', false)
    emit('enregistree')
  } catch (error) {
    erreur.value = error.message
  }
}
</script>

<template>
  <ion-modal :is-open="ouvert" @didPresent="erreur = ''" @didDismiss="emit('update:ouvert', false)">
    <ion-header class="entete-modale">
      <ion-toolbar>
        <ion-title>{{ depense ? 'Modifier la dépense' : 'Nouvelle dépense' }}</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="emit('update:ouvert', false)">Fermer</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ExpenseForm :depense="valeurs" @save="enregistrer" />
      <ion-note v-if="erreur" color="danger" class="erreur-depense">{{ erreur }}</ion-note>
    </ion-content>
  </ion-modal>
</template>
