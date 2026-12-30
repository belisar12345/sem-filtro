window.SF = window.SF || {};

window.SF.firebaseConfig = {
  apiKey: "AIzaSyD9Cac_SVzBZ5sm5s2UYqvPboCVpVot31s",
  authDomain: "sem-filtro-portal.firebaseapp.com",
  projectId: "sem-filtro-portal",
  storageBucket: "sem-filtro-portal.firebasestorage.app",
  messagingSenderId: "515637796281",
  appId: "1:515637796281:web:7ce8bdfcfcddf5bc44ea68",
  measurementId: "G-FHMCGE4MKP"
};

(function initFirebaseCompat() {
  try {
    if (typeof firebase !== "undefined") {
      if (!firebase.apps.length) {
        firebase.initializeApp(window.SF.firebaseConfig);
      }
      if (typeof firebase.firestore === "function") {
        window.SF.db = firebase.firestore();
      }
      if (typeof firebase.auth === "function") {
        window.SF.auth = firebase.auth();
      }
    }
  } catch (e) {
    console.warn("Firebase não inicializado:", e);
  }
})();
