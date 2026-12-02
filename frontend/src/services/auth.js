import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { app } from './firebase.js'

export const auth = getAuth(app)

export const connexionEmailMotDePasse = (email, motDePasse) =>
  signInWithEmailAndPassword(auth, email, motDePasse)

export const inscriptionEmailMotDePasse = (email, motDePasse) =>
  createUserWithEmailAndPassword(auth, email, motDePasse)

// Ouvre la fenêtre Google. Sur un navigateur, la première connexion crée le compte.
export const connexionGoogle = () => signInWithPopup(auth, new GoogleAuthProvider())

export const ecouterUtilisateur = (onChange, onError) =>
  onAuthStateChanged(auth, onChange, onError)

export const deconnexion = () => signOut(auth)

// Transforme une erreur Firebase en message clair pour l'utilisateur
export function messageErreurAuth (error) {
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
