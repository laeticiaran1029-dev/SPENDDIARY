<script setup>
import { computed } from 'vue'

defineProps({
  ecran: { type: String, required: true },
})

const emit = defineEmits(['naviguer', 'ajouter'])

// Icônes simples (Material Design), dessinées en SVG
const onglets = [
  { id: 'accueil', nom: 'Accueil', icone: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
  {
    id: 'historique',
    nom: 'Historique',
    icone: 'M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z',
  },
  {
    id: 'epargne',
    nom: 'Épargne',
    icone: 'M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
  },
  { id: 'bilan', nom: 'Bilan', icone: 'M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z' },
]

const gauche = computed(() => onglets.slice(0, 2))
const droite = computed(() => onglets.slice(2))
</script>

<template>
  <nav class="barre" aria-label="Navigation principale">
    <div class="groupe">
      <button
        v-for="onglet in gauche"
        :key="onglet.id"
        class="onglet"
        :class="{ actif: ecran === onglet.id }"
        type="button"
        @click="emit('naviguer', onglet.id)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="onglet.icone" /></svg>
        {{ onglet.nom }}
      </button>
    </div>

    <button class="plus" type="button" aria-label="Ajouter une dépense" @click="emit('ajouter')">
      +
    </button>

    <div class="groupe">
      <button
        v-for="onglet in droite"
        :key="onglet.id"
        class="onglet"
        :class="{ actif: ecran === onglet.id }"
        type="button"
        @click="emit('naviguer', onglet.id)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="onglet.icone" /></svg>
        {{ onglet.nom }}
      </button>
    </div>
  </nav>
</template>

<style scoped src="../style/barre.css"></style>
