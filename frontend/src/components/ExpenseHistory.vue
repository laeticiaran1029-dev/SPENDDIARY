<template>
  <div class="ion-padding">
    <div v-if="depenses.length === 0" class="vide">
  <span class="vide-icone">
    <ion-icon :icon="receiptOutline"></ion-icon>
  </span>
  <strong>Aucune dépense pour le moment</strong>
  <p>Appuie sur « − Dépense » pour en ajouter une.</p>
</div>

    <!-- Liste des dépenses -->
    <ion-list v-else>
      <ion-item v-for="d in depensesTriees" :key="d.id" class="ligne-depense">
        <!-- Infos no gauche -->
        <ion-label>
          <h2>{{ d.categorie }}</h2>
          <p>{{ d.description || 'Sans description' }} · {{ d.date_depense }}</p>
        </ion-label>

        <!-- Montant a droite -->
        <strong slot="end" class="montant">
          {{ d.montant.toLocaleString('fr-FR') }} Ar
        </strong>

        <!-- Boutons d'action -->
        <ion-button slot="end" fill="clear" color="primary" @click="emit('edit', d.id)">
          <ion-icon slot="icon-only" :icon="createOutline"></ion-icon>
        </ion-button>
        <ion-button slot="end" fill="clear" color="danger" @click="confirmerSuppression(d.id)">
          <ion-icon slot="icon-only" :icon="trashOutline"></ion-icon>
        </ion-button>
      </ion-item>
    </ion-list>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { IonList, IonItem, IonLabel, IonButton, IonIcon, alertController } from '@ionic/vue'
import { createOutline, trashOutline, receiptOutline } from 'ionicons/icons'

// On reçoit la liste des depenses du parent (Maeva)
const props = defineProps({
  depenses: {
    type: Array,
    default: () => []
  }
})

// On prepare les evenements pour le parent
const emit = defineEmits(['edit', 'delete'])

// On trie les depenses de la plus recente a la plus ancienne
const depensesTriees = computed(() => {
  return [...props.depenses].sort((a, b) => new Date(b.date_depense) - new Date(a.date_depense))
})

// Fonction pour demander confirmation avant de supprimer
async function confirmerSuppression(id) {
  const alert = await alertController.create({
    header: 'Confirmer',
    message: 'Voulez-vous vraiment supprimer cette dépense ?',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { 
        text: 'Supprimer', 
        role: 'destructive',
        handler: () => emit('delete', id) // Si on confirme, on éemet l'evenement delete avec l'id de la dépense
      }
    ]
  })
  await alert.present()
}
</script>

<style scoped>
.vide {
  padding: 22px 16px;
  border-radius: 24px;
  background: #ffffff;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.04);
  text-align: center;
}
.vide-icone {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin: 0 auto 12px;
  border-radius: 14px;
  background: #fff1a8;
  font-size: 22px;
}
.vide strong { font-size: 13px; }
.vide p { margin: 6px 0 0; font-size: 11px; color: #6b6b63; }
.montant {
  font-size: 1.1rem;
  margin-right: 8px;
}
h2 {
  font-weight: 600;
  text-transform: capitalize;
}
.ligne-depense {
  --padding-start: 16px;
  --inner-padding-end: 8px;
  --min-height: 60px; /* Assure une bonne hauteur de ligne */
}

.montant {
  font-size: 1.1rem;
  font-weight: 700;
  margin-right: 12px;
}

h2 {
  font-weight: 600;
  text-transform: capitalize;
}

/* Pour que la description très longue ne casse pas le design */
ion-label p {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>