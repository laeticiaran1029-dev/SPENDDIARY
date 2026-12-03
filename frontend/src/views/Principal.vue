<script setup>
import { computed, ref } from 'vue'
import BarreNavigation from '../components/BarreNavigation.vue'
import Bilan from './Bilan.vue'
import Dashboard from './Dashboard.vue'
import Historique from './Historique.vue'

const props = defineProps({
  utilisateur: { type: Object, default: null },
})

const emit = defineEmits(['deconnexion'])

const vues = { accueil: Dashboard, historique: Historique, bilan: Bilan }
const ecran = ref('accueil')

const vueCourante = computed(() => vues[ecran.value])
// Seul l'Accueil a besoin de connaître le compte (pour dire bonjour)
const proprietes = computed(() => (ecran.value === 'accueil' ? { utilisateur: props.utilisateur } : {}))
</script>

<template>
  <component
    :is="vueCourante"
    :key="ecran"
    v-bind="proprietes"
    @deconnexion="emit('deconnexion')"
  />

  <BarreNavigation :ecran="ecran" @naviguer="ecran = $event" />
</template>
