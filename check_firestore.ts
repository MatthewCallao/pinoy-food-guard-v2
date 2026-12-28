import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { readFileSync } from 'fs';

const firebaseConfig = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf-8'));
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function checkData() {
  console.log("--- Fetching Scans from Firestore ---");
  try {
    const scansCol = collection(db, 'scans');
    const q = query(scansCol, orderBy('timestamp', 'desc'));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      console.log("No scan history found in Firestore.");
    } else {
      const scans = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      console.table(scans);
    }

    console.log("\n--- User Stats Summary ---");
    const statsCol = collection(db, 'stats');
    const statsSnapshot = await getDocs(statsCol);
    const stats = statsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.table(stats);
    
    process.exit(0);
  } catch (error) {
    console.error("Error fetching data:", error);
    process.exit(1);
  }
}

checkData();
