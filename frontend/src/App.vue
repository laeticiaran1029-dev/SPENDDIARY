<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { connexionEmailMotDePasse, deconnexion, ecouterUtilisateur } from './services/auth.js'
import { testConnexion } from './services/testConnexion.js'

const email = ref('')
const motDePasse = ref('')
const utilisateur = ref(null)
const chargement = ref(true)
const envoi = ref(false)
const erreur = ref('')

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

async function connecter () {
  erreur.value = ''
  envoi.value = true

  try {
    await connexionEmailMotDePasse(email.value.trim(), motDePasse.value)
    motDePasse.value = ''
  } catch (error) {
    console.error('Échec de connexion Firebase Auth :', error)
    erreur.value = error.code === 'auth/invalid-credential'
      ? 'Adresse e-mail ou mot de passe incorrect.'
      : 'Connexion impossible. Vérifie tes informations et réessaie.'
  } finally {
    envoi.value = false
  }
}

const modeDev = import.meta.env.DEV
const resultatTest = ref('')
const testEnCours = ref(false)

async function tester () {
  resultatTest.value = ''
  testEnCours.value = true

  try {
    await testConnexion(etape => {
      resultatTest.value = `Étape : ${etape}...`
    })
    resultatTest.value = 'Firestore OK : écriture et relecture réussies.'
  } catch (error) {
    console.error('Échec du test Firestore :', error)
    resultatTest.value = error.code === 'permission-denied'
      ? 'Accès refusé : vérifie les règles Firestore et l’UID.'
      : error.message
  } finally {
    testEnCours.value = false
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
  <main class="auth-page">
    <section class="auth-card" aria-labelledby="auth-title">
      <p class="brand">SpendDiary</p>

      <p v-if="chargement" role="status">Vérification de la session...</p>

      <template v-else-if="utilisateur">
        <h1 id="auth-title">Connexion réussie</h1>
        <p class="description">Connecté avec {{ utilisateur.email }}</p>
        <template v-if="modeDev">
          <p class="notice">UID : {{ utilisateur.uid }}</p>
          <button class="primary" type="button" :disabled="testEnCours" @click="tester">
            {{ testEnCours ? 'Test en cours...' : 'Tester Firestore' }}
          </button>
          <p v-if="resultatTest" class="notice" role="status">{{ resultatTest }}</p>
        </template>
        <button class="primary" type="button" @click="deconnecter">Se déconnecter</button>
      </template>

      <template v-else>
        <h1 id="auth-title">Connexion</h1>
        <p class="description">Connecte-toi avec ton compte SpendDiary.</p>

        <form class="auth-form" @submit.prevent="connecter">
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
            autocomplete="current-password"
            required
          >

          <button class="primary" type="submit" :disabled="envoi">
            {{ envoi ? 'Connexion...' : 'Se connecter' }}
          </button>
        </form>
      </template>

      <p v-if="erreur" class="error" role="alert">{{ erreur }}</p>
    </section>
  </main>
</template>

<style scoped>
.auth-page {
  display: grid;
  min-height: 100svh;
  place-items: center;
  padding: 24px;
}

.auth-card {
  width: min(100%, 420px);
  padding: 32px;
  border: 1px solid var(--border);
  border-radius: 16px;
  background: var(--bg);
  box-shadow: var(--shadow);
  text-align: left;
}

.brand {
  margin-bottom: 12px;
  color: var(--accent);
  font-weight: 700;
}

.auth-card h1 {
  margin: 0 0 8px;
  font-size: 32px;
}

.description,
.notice {
  color: var(--text);
}

.notice {
  margin: 20px 0;
  font-size: 14px;
}

.auth-form {
  display: grid;
  gap: 10px;
  margin-top: 24px;
}

.auth-form label {
  margin-top: 8px;
  color: var(--text-h);
  font-size: 14px;
  font-weight: 600;
}

.auth-form input {
  width: 100%;
  box-sizing: border-box;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font: inherit;
}

.primary {
  display: block;
  width: 100%;
  min-height: 44px;
  margin-top: 12px;
  border: 0;
  border-radius: 8px;
  background: var(--accent);
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-weight: 600;
}

.primary:disabled {
  cursor: wait;
  opacity: 0.65;
}

.error {
  margin-top: 16px;
  color: #b42318;
}
</style>
