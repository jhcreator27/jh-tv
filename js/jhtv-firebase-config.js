/* Configurazione web del progetto Firebase di JH TV (Impostazioni progetto → Le tue app).
   Questi valori sono pubblici per natura: la sicurezza sta nelle regole in firebase/firestore.rules.
   Google Analytics non è attivo (richiederebbe il consenso ai cookie). */
window.JHTV_FIREBASE = {
  apiKey: "AIzaSyD02IXTz3yIhLymuMsY3RtDoSdAvSQHdLE",
  authDomain: "jhtv-ba214.firebaseapp.com",
  projectId: "jhtv-ba214",
  storageBucket: "jhtv-ba214.firebasestorage.app",
  messagingSenderId: "829291307353",
  appId: "1:829291307353:web:8ec6707d3b636a2772ec48"
};
/* Chiave PUBBLICA delle notifiche dei promemoria (creata con tools/chiavi-notifiche.html).
   Vuota = promemoria solo con il sito aperto. La chiave privata sta solo nei Secrets di GitHub. */
window.JHTV_PUSH_KEY = "";
/* Chiave del SITO reCAPTCHA Enterprise per Firebase App Check (pubblica: blocca i robot senza captcha).
   Vuota = App Check spento. Vedi docs/app-check.md prima di attivare l'applicazione in Firebase. */
window.JHTV_APPCHECK_KEY = "";
/* JH NEWS · banner pubblicitari venduti (vuoto = invito «Il tuo banner qui» verso la pagina Pubblicità).
   Spazi: top (sotto la prima pagina), mid (tra le sezioni), side (colonna destra). Esempio:
   window.JHNEWS_ADS = { top: { img: "https://…/banner-970x250.jpg", url: "https://sito-cliente.it", alt: "Nome cliente" } }; */
window.JHNEWS_ADS = window.JHNEWS_ADS || {};
