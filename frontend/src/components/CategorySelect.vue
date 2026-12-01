<template>
  <ion-select 
    label="Catégorie" 
    interface="action-sheet" 
    placeholder="Choisir"
    :value="modelValue" 
    @ionChange="emit('update:modelValue', $event.detail.value)"
  >
    <ion-select-option v-for="c in CATEGORIES" :key="c" :value="c">
      {{ c }}
    </ion-select-option>
  </ion-select>
</template>

<script setup>
import { IonSelect, IonSelectOption } from '@ionic/vue'
import { CATEGORIES } from '../constants/categories'
defineProps({
  modelValue: String
})

const emit = defineEmits(['update:modelValue'])
</script>