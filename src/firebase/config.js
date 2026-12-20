// src/firebase/config.js - Configuración de Firebase
import { initializeApp } from 'firebase/app';

const firebaseConfig = {
  apiKey: 'AIzaSyAvE0wjrSr5FmDb0Mt_SXSamfW2kR2b5gc',
  authDomain: 'bella-app-cea77.firebaseapp.com',
  databaseURL: 'https://bella-app-cea77-default-rtdb.firebaseio.com',
  projectId: 'bella-app-cea77',
  storageBucket: 'bella-app-cea77.firebasestorage.app',
  messagingSenderId: '367247061913',
  appId: '1:367247061913:web:d526629fa5449fa48f5908',
};

export const app = initializeApp(firebaseConfig);
