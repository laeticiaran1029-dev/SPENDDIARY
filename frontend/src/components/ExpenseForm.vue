<template>
  <div class="ion-padding">
    <!-- Champ Montant -->
        <ion-item>
      <ion-input 
        label="Montant" 
        label-placement="floating"
        type="number" 
        inputmode="numeric" 
        placeholder="0 Ar"
        class="ion-text-end" 
        v-model="montant"
      ></ion-input>
    </ion-item>
    <ion-note color="danger" v-if="erreurs.montant" class="ion-padding-start">
      {{ erreurs.montant }}
    </ion-note>

    <!-- Champ Catégorie -->
    <ion-item lines="none">
      <CategorySelect v-model="categorie" />
    </ion-item>
    <ion-note color="danger" v-if="erreurs.categorie" class="ion-padding-start">
      {{ erreurs.categorie }}
    </ion-note>

    <!-- Champ Date -->
        <!-- Champ Date : fixée automatiquement, non modifiable -->
    <ion-item>
      <ion-input 
        label="Date" 
        label-placement="floating"
        type="date" 
        v-model="date"
        disabled
      ></ion-input>
    </ion-item>
    
    <!-- Champ Description -->
    <ion-item>
      <ion-textarea 
        label="Description (facultatif)" 
        label-placement="floating"
        placeholder="Ex: Sakafo"
        v-model="description"
        :rows="2"
      ></ion-textarea>
    </ion-item>

    <!-- Bouton Enregistrer -->
    <ion-button 
      expand="block" 
      class="ion-margin-top" 
      @click="enregistrer"
      :disabled="enCours"
    >
      {{ enCours ? 'Enregistrement...' : 'Enregistrer' }}
    </ion-button>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { IonItem, IonInput, IonTextarea, IonButton, IonNote } from '@ionic/vue'
import CategorySelect from './CategorySelect.vue'


const props = defineProps({
  depense: { type: Object, default: null }
})

const emit = defineEmits(['save'])

const today = new Date().toLocaleDateString('sv-SE')

// Les champs du formulaire
const montant = ref(props.depense?.montant ?? '')
const categorie = ref(props.depense?.categorie ?? '')
const date = ref(props.depense?.date_depense ?? today)
const description = ref(props.depense?.description ?? '')

const enCours = ref(false)
const erreurs = ref({})
// Chaque erreur disparaît dès que son champ est corrigé
watch(montant, valeur => {
  if (Number(valeur) > 0) delete erreurs.value.montant
})
watch(categorie, valeur => {
  if (valeur) delete erreurs.value.categorie
})

// Si la prop 'depense' change (mode modification), on met à jour les champs
watch(() => props.depense, (nouvelleDepense) => {
  if (nouvelleDepense) {
    montant.value = nouvelleDepense.montant
    categorie.value = nouvelleDepense.categorie
    date.value = nouvelleDepense.date_depense
    description.value = nouvelleDepense.description
  }
})

function enregistrer() {
  erreurs.value = {}
  
  // Validation
  if (!(Number(montant.value) > 0)) {
    erreurs.value.montant = 'Indiquez un montant supérieur à 0'
  }
  if (!categorie.value) {
    erreurs.value.categorie = 'Choisissez une catégorie'
  }

  if (Object.keys(erreurs.value).length > 0) return

  enCours.value = true

  const nouvelleDepense = {
    montant: Number(montant.value),
    categorie: categorie.value,
    date_depense: date.value,
    description: description.value.trim()
  }

  // Save an'le depense
  emit('save', nouvelleDepense)
  
  if (!props.depense) { 
    montant.value = ''
    categorie.value = ''
    description.value = ''
    date.value = today
  }
  
  enCours.value = false
}
</script>