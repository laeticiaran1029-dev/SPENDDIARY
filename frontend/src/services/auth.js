import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { app } from './firebase.js'

export const auth = getAuth(app)

export const connexionEmailMotDePasse = (email, motDePasse) =>
  signInWithEmailAndPassword(auth, email, motDePasse)

export const ecouterUtilisateur = (onChange, onError) =>
  onAuthStateChanged(auth, onChange, onError)

export const deconnexion = () => signOut(auth)
