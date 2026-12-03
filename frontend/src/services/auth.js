import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { app } from './firebase.js'

const estNatif = Capacitor.isNativePlatform()

// Sur Android, getAuth() peut rester bloqué dans la WebView :
// on initialise Auth avec une persistance IndexedDB.
function creerAuth () {
  if (!estNatif) return getAuth(app)
  try {
    return initializeAuth(app, { persistence: indexedDBLocalPersistence })
  } catch {
    // Auth déjà initialisé ailleurs : on récupère l'instance existante
    return getAuth(app)
  }
}

export const auth = creerAuth()

export const connexionEmailMotDePasse = (email, motDePasse) =>
  signInWithEmailAndPassword(auth, email, motDePasse)

export const inscriptionEmailMotDePasse = (email, motDePasse) =>
  createUserWithEmailAndPassword(auth, email, motDePasse)

// Sur Android : fenêtre Google native. Sur navigateur : pop-up Google.
// La première connexion crée le compte.
export async function connexionGoogle () {
  if (!estNatif) {
    return signInWithPopup(auth, new GoogleAuthProvider())
  }

  const resultat = await FirebaseAuthentication.signInWithGoogle()
  const idToken = resultat.credential?.idToken
  if (!idToken) {
    throw { code: 'auth/popup-closed-by-user' }
  }
  const credential = GoogleAuthProvider.credential(idToken)
  return signInWithCredential(auth, credential)
}

export const ecouterUtilisateur = (onChange, onError) =>
  onAuthStateChanged(auth, onChange, onError)

export async function deconnexion () {
  // Sur Android, on déconnecte aussi le compte Google natif
  // pour pouvoir choisir un autre compte à la prochaine connexion.
  if (estNatif) {
    try {
      await FirebaseAuthentication.signOut()
    } catch (error) {
      console.warn('Déconnexion Google native impossible :', error)
    }
  }
  return signOut(auth)
}

// Transforme une erreur Firebase en message clair pour l'utilisateur
export function messageErreurAuth (error) {
  // Annulation de la fenêtre Google native (Android)
  const message = String(error?.message || '').toLowerCase()
  if (message.includes('cancel') || message.includes('annul')) {
    return 'Connexion Google annulée.'
  }

  switch (error?.code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Adresse e-mail ou mot de passe incorrect.'
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.'
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse e-mail. Connecte-toi.'
    case 'auth/weak-password':
      return 'Mot de passe trop court : 6 caractères minimum.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Connexion Google annulée.'
    case 'auth/popup-blocked':
      return 'Le navigateur a bloqué la fenêtre Google. Autorise les fenêtres pop-up.'
    case 'auth/account-exists-with-different-credential':
      return 'Un compte existe déjà avec cette adresse e-mail, mais avec une autre méthode de connexion.'
    case 'auth/operation-not-allowed':
      return 'Cette méthode de connexion n’est pas activée dans Firebase.'
    case 'auth/network-request-failed':
      return 'Pas de connexion Internet. Réessaie.'
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Réessaie dans quelques minutes.'
    default:
      return 'Opération impossible. Vérifie tes informations et réessaie.'
  }
}