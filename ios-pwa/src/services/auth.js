import { auth } from './firebase.js';
import { signInWithCustomToken, signOut } from 'firebase/auth';
import { getFunctions, httpsCallable } from 'firebase/functions';

// Profil mahasiswa yang sedang login
let _profile = null;

export class AuthService {
    /**
     * Login dengan NIM + Tanggal Lahir via Cloud Function loginWithNim.
     * Cloud Function memverifikasi ke Firestore dan mengembalikan Custom Token.
     */
    static async loginWithNim(nim, dob) {
        try {
            const normalizedNim = nim.trim();
            const normalizedDob = dob.trim();

            // Panggil Cloud Function
            const functions = getFunctions(undefined, 'asia-southeast1');
            const loginFn = httpsCallable(functions, 'loginWithNim');

            let result;
            try {
                result = await loginFn({ nim: normalizedNim, dob: normalizedDob });
            } catch (fnError) {
                // Handle error dari Cloud Function
                const msg = fnError.message || 'Login gagal.';
                if (msg.includes('tidak ditemukan') || msg.includes('not-found')) {
                    return { success: false, message: 'NIM tidak ditemukan. Pastikan NIM sudah terdaftar.' };
                }
                if (msg.includes('tanggal lahir') || msg.includes('invalid-argument')) {
                    return { success: false, message: 'Tanggal lahir tidak sesuai. Periksa kembali.' };
                }
                if (msg.includes('Terlalu banyak') || msg.includes('resource-exhausted')) {
                    return { success: false, message: msg };
                }
                // Fallback ke login Firestore langsung jika Cloud Function tidak tersedia
                console.warn('[Auth] Cloud Function tidak tersedia, fallback ke Firestore langsung:', fnError);
                return await AuthService._loginFallback(normalizedNim, normalizedDob);
            }

            const data = result.data;
            if (!data.success || !data.token) {
                return { success: false, message: 'Login gagal. Coba lagi.' };
            }

            // Sign in ke Firebase Auth dengan custom token
            await signInWithCustomToken(auth, data.token);

            // Simpan profil
            _profile = data.profile;
            localStorage.setItem('user_nim', normalizedNim);
            localStorage.setItem('user_profile', JSON.stringify(_profile));

            return { success: true, nim: normalizedNim, profile: _profile };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'Gagal terhubung ke server. Periksa koneksi internet.' };
        }
    }

    /**
     * Fallback login langsung ke Firestore jika Cloud Function belum di-deploy.
     * Digunakan saat project masih di Spark plan.
     */
    static async _loginFallback(nim, dob) {
        try {
            const { collection, query, where, limit, getDocs } = await import('firebase/firestore');
            const { db } = await import('./firebase.js');
            const { signInAnonymously: anonLogin } = await import('firebase/auth');

            function normalizeDate(dateStr) {
                if (!dateStr) return '';
                const cleaned = dateStr.trim().replace(/\s/g, '');
                // yyyy-mm-dd atau yyyy/mm/dd atau yyyy.mm.dd
                const ymd = cleaned.match(/^(\d{4})[-/.]( ?\d{1,2})[-/.](\d{1,2})$/);
                if (ymd) return `${ymd[3].trim().padStart(2,'0')}/${ymd[2].trim().padStart(2,'0')}/${ymd[1]}`;
                // dd-mm-yyyy atau dd/mm/yyyy
                const dmy = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
                if (dmy) return `${dmy[1].padStart(2,'0')}/${dmy[2].padStart(2,'0')}/${dmy[3]}`;
                return cleaned;
            }

            const q = query(
                collection(db, 'users'),
                where('nim_nip', '==', nim),
                where('role', '==', 'student'),
                limit(1)
            );
            const snap = await getDocs(q);

            if (snap.empty) {
                return { success: false, message: 'NIM tidak ditemukan. Pastikan NIM sudah terdaftar.' };
            }

            const userDoc = snap.docs[0];
            const userData = userDoc.data();

            const storedDob = normalizeDate(userData.tanggal_lahir || userData.dob || '');
            const inputDob = normalizeDate(dob);

            console.log('[Auth] storedDob:', storedDob, '| inputDob:', inputDob);

            // Jika tidak ada tanggal lahir di Firestore, lewati validasi
            if (storedDob && inputDob && storedDob !== inputDob) {
                return {
                    success: false,
                    message: `Tanggal lahir tidak sesuai. Periksa kembali format tanggal (DD/MM/YYYY).`
                };
            }

            // Login anonymous untuk akses Firestore
            await anonLogin(auth);

            _profile = {
                uid: userDoc.id,
                nim,
                displayName: userData.full_name || userData.name || `Mahasiswa ${nim}`,
                jurusan: userData.jurusan || '',
                semester: userData.semester?.toString() || '',
                className: userData.class_name || userData.kelas || '',
                tanggalLahir: userData.tanggal_lahir || '',
                email: userData.email || '',
                angkatan: userData.angkatan?.toString() || '',
                status: userData.status || 'Aktif',
            };

            localStorage.setItem('user_nim', nim);
            localStorage.setItem('user_profile', JSON.stringify(_profile));

            return { success: true, nim, profile: _profile };
        } catch(e) {
            console.error('Fallback login error:', e);
            return { success: false, message: 'Gagal terhubung ke server.' };
        }
    }

    static async logout() {
        _profile = null;
        localStorage.removeItem('user_nim');
        localStorage.removeItem('user_profile');
        try { await signOut(auth); } catch(e) { console.error(e); }
        window.appRouter.navigate('/login');
    }

    static getCurrentUser() {
        return localStorage.getItem('user_nim');
    }

    static getProfile() {
        if (_profile) return _profile;
        const stored = localStorage.getItem('user_profile');
        if (stored) {
            try {
                _profile = JSON.parse(stored);
                return _profile;
            } catch(e) {}
        }
        return null;
    }
}
