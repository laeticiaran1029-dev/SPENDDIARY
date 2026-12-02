<script setup>
import { computed, ref } from 'vue'
import BarreNavigation from '../components/BarreNavigation.vue'
import AjoutDepense from './AjoutDepense.vue'
import Bilan from './Bilan.vue'
import Dashboard from './Dashboard.vue'
import Epargne from './Epargne.vue'
import Historique from './Historique.vue'

const props = defineProps({
  utilisateur: { type: Object, default: null },
})

const emit = defineEmits(['deconnexion'])

const vues = { accueil: Dashboard, historique: Historique, epargne: Epargne, bilan: Bilan }

const ecran = ref('accueil')
const ajoutOuvert = ref(false)
// Chaque ajout de dépense change la version : l'écran affiché se recharge
const version = ref(0)

const vueCourante = computed(() => vues[ecran.value])
// Seul l'Accueil a besoin de connaître le compte (pour dire bonjour)
const proprietes = computed(() => (ecran.value === 'accueil' ? { utilisateur: props.utilisateur } : {}))
</script>

<template>
  <component
    :is="vueCourante"
    :key="`${ecran}-${version}`"
    v-bind="proprietes"
    @deconnexion="emit('deconnexion')"
  />

  <BarreNavigation :ecran="ecran" @naviguer="ecran = $event" @ajouter="ajoutOuvert = true" />

  <AjoutDepense v-model:ouvert="ajoutOuvert" @ajoutee="version += 1" />
</template>
