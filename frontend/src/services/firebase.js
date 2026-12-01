import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyCF7Mbbmfb5IO2ghkOXpLJk5n-GA9p9JMU",
  authDomain: "spenddiary-facee.firebaseapp.com",
  projectId: "spenddiary-facee",
  storageBucket: "spenddiary-facee.firebasestorage.app",
  messagingSenderId: "475969306320",
  appId: "1:475969306320:web:c7a6c53ddd2751815ca8d5",
  measurementId: "G-RS4GMFBKM2"
};

export const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)