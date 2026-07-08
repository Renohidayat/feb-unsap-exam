import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: 'AIzaSyC3YsUn-001ySM3KiIMTHBbU9N4hLA9jaQ',
    projectId: 'feb-unsap-exam',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function run() {
    const snap = await getDocs(collection(db, 'exams'));
    snap.docs.forEach(doc => {
        const data = doc.data();
        console.log("EXAM ID:", doc.id);
        console.log("Title:", data.title || data.course_name);
        console.log("Kelas:", data.kelas);
        console.log("Jurusan:", data.jurusan || data.prodi);
        console.log("Semester:", data.semester);
        console.log("Status:", data.status);
        console.log("Start Time:", data.start_time ? data.start_time.toDate() : "N/A");
        console.log("Camel StartTime:", data.startTime ? data.startTime.toDate() : "N/A");
        console.log("Duration:", data.duration_minutes || data.duration);
        console.log("-----------------------");
    });
}
run().then(() => process.exit(0)).catch(e => console.error(e));
