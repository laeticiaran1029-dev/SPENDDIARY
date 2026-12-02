<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { IonApp } from '@ionic/vue'
import {
  connexionEmailMotDePasse,
  connexionGoogle,
  deconnexion,
  ecouterUtilisateur,
  inscriptionEmailMotDePasse,
  messageErreurAuth,
} from './services/auth.js'
import logo from './assets/logo.png'
import Principal from './views/Principal.vue'

// « connexion » ou « inscription »
const mode = ref('connexion')
const email = ref('')
const motDePasse = ref('')
const confirmation = ref('')
const utilisateur = ref(null)
const chargement = ref(true)
const envoi = ref(false)
const erreur = ref('')

const inscription = computed(() => mode.value === 'inscription')

let arreterEcoute = () => {}

onMounted(() => {
  arreterEcoute = ecouterUtilisateur(
    user => {
      utilisateur.value = user
      chargement.value = false
    },
    error => {
      console.error('Impossible de vérifier la session Firebase Auth :', error)
      erreur.value = 'Impossible de vérifier la session. Réessaie.'
      chargement.value = false
    },
  )
})

onUnmounted(() => arreterEcoute())

function changerMode () {
  mode.value = inscription.value ? 'connexion' : 'inscription'
  erreur.value = ''
  motDePasse.value = ''
  confirmation.value = ''
}

async function valider () {
  erreur.value = ''

  if (inscription.value) {
    if (motDePasse.value.length < 6) {
      erreur.value = 'Le mot de passe doit contenir au moins 6 caractères.'
      return
    }
    if (motDePasse.value !== confirmation.value) {
      erreur.value = 'Les deux mots de passe ne sont pas identiques.'
      return
    }
  }

  envoi.value = true

  try {
    const action = inscription.value ? inscriptionEmailMotDePasse : connexionEmailMotDePasse
    await action(email.value.trim(), motDePasse.value)
    motDePasse.value = ''
    confirmation.value = ''
  } catch (error) {
    console.error('Échec de l’authentification Firebase :', error)
    erreur.value = messageErreurAuth(error)
  } finally {
    envoi.value = false
  }
}

async function avecGoogle () {
  erreur.value = ''
  envoi.value = true

  try {
    await connexionGoogle()
  } catch (error) {
    console.error('Échec de la connexion Google :', error)
    erreur.value = messageErreurAuth(error)
  } finally {
    envoi.value = false
  }
}

async function deconnecter () {
  erreur.value = ''

  try {
    await deconnexion()
  } catch (error) {
    console.error('Échec de déconnexion Firebase Auth :', error)
    erreur.value = 'Déconnexion impossible. Réessaie.'
  }
}
</script>

<template>
  <ion-app v-if="utilisateur">
    <Principal :utilisateur="utilisateur" @deconnexion="deconnecter" />
  </ion-app>

  <main v-else class="connexion">
    <header class="hero">
      <img class="logo" :src="logo" alt="SpendDiary" width="640" height="415">
      <p class="accroche">Votre carnet de dépenses, simple et sous contrôle.</p>
    </header>

    <section class="carte" aria-labelledby="auth-title">
      <h1 id="auth-title">{{ inscription ? 'Inscription' : 'Connexion' }}</h1>
      <p class="description">
        {{
          inscription
            ? 'Crée ton compte SpendDiary en quelques secondes.'
            : 'Connecte-toi avec ton compte SpendDiary.'
        }}
      </p>

      <p v-if="chargement" class="statut" role="status">Vérification de la session...</p>

      <template v-else>
        <form class="formulaire" @submit.prevent="valider">
          <label for="email">Adresse e-mail</label>
          <input
            id="email"
            v-model="email"
            type="email"
            autocomplete="username"
            required
          >

          <label for="password">Mot de passe</label>
          <input
            id="password"
            v-model="motDePasse"
            type="password"
            :autocomplete="inscription ? 'new-password' : 'current-password'"
            required
          >

          <template v-if="inscription">
            <label for="confirmation">Confirmer le mot de passe</label>
            <input
              id="confirmation"
              v-model="confirmation"
              type="password"
              autocomplete="new-password"
              required
            >
          </template>

          <button class="bouton" type="submit" :disabled="envoi">
            {{
              envoi
                ? 'Veuillez patienter...'
                : inscription
                  ? 'Créer mon compte'
                  : 'Se connecter'
            }}
          </button>
        </form>

        <p class="separateur"><span>ou</span></p>

        <button class="bouton-google" type="button" :disabled="envoi" @click="avecGoogle">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          Continuer avec Google
        </button>

        <p class="bascule">
          {{ inscription ? 'Tu as déjà un compte ?' : 'Pas encore de compte ?' }}
          <button class="lien" type="button" @click="changerMode">
            {{ inscription ? 'Se connecter' : 'S’inscrire' }}
          </button>
        </p>
      </template>

      <p v-if="erreur" class="erreur" role="alert">{{ erreur }}</p>
    </section>
  </main>
</template>

<style scoped src="./style/connexion.css"></style>
