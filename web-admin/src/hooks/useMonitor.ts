import { useEffect, useState, useRef, useCallback } from 'react';
import { ref, onValue } from 'firebase/database';
import {
  collection, query, where, onSnapshot,
  doc, updateDoc, getDoc, serverTimestamp
} from 'firebase/firestore';
import { rtdb, db } from '../lib/firebase';

// ─── Interfaces ────────────────────────────────────────────────

export interface ExamInfo {
  examId: string;
  title: string;
  courseName: string;
  room: string;
  className: string;
  supervisorName?: string;
  startTime: Date | null;
  durationMinutes: number;
  status: string;
  semester?: string;
  sks?: string;
  prodi?: string;
  sifatUjian?: string;
}

export interface StudentSession {
  sessionId: string;
  userId: string;      // NIM
  nim: string;         // NIM eksplisit
  name: string;        // Nama lengkap mahasiswa
  studentName: string; // Nama dari session doc
  className: string;   // Kelas mahasiswa
  courseName: string;  // Mata kuliah yang sedang diujikan
  platform: 'android_apk' | 'ios_seb';
  status: 'active' | 'completed' | 'kicked';
  online: boolean;
  level: number;
  lastViolation?: string;
  progress: number;
  totalQuestions: number;
  lastHeartbeat: number;
}

export interface ViolationLog {
  id: string;
  userId: string;
  level: number;
  last_violation: string;
  timestamp: number;
  severity?: string;
  nim?: string;
  name?: string;
  detectionMethod?: string;
  platform?: string;
}

// ─── Hook: fetch data ujian sekali (tidak realtime, efisien) ───

export const useExamInfo = (examId: string) => {
  const [examInfo, setExamInfo] = useState<ExamInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!examId) { setLoading(false); return; }

    const fetchExam = async () => {
      try {
        const snap = await getDoc(doc(db, 'exams', examId));
        if (snap.exists()) {
          const d = snap.data();
          // support both snake_case (admin) and camelCase (android)
          const startRaw = d.start_time ?? d.startTime;
          
          // Get kelas string
          let kelasStr = '';
          if (d.kelas) {
            kelasStr = Array.isArray(d.kelas) ? d.kelas.join(', ') : d.kelas.toString();
          } else if (d.class_name || d.className) {
            kelasStr = d.class_name ?? d.className;
          }

          // Get dosen/supervisor name
          const dosenName = d.lecturer_name ?? d.supervisor_name ?? d.supervisorName ?? '';

          setExamInfo({
            examId: snap.id,
            title: d.title ?? d.course_name ?? d.courseName ?? 'Ujian',
            courseName: d.course_name ?? d.courseName ?? '',
            room: d.room ?? '',
            className: kelasStr || '—',
            supervisorName: dosenName || '—',
            startTime: startRaw?.toDate ? startRaw.toDate() : null,
            durationMinutes: d.duration_minutes ?? d.duration ?? 120,
            status: d.status ?? '',
            semester: d.semester?.toString() ?? '',
            sks: d.sks?.toString() ?? '',
            prodi: d.prodi ?? d.jurusan ?? '',
            sifatUjian: d.sifat_ujian ?? d.sifatUjian ?? '',
          });
        }
      } catch (err) {
        console.error('Gagal fetch exam info:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchExam();
  }, [examId]);

  return { examInfo, loading };
};

// ─── Hook: live monitoring mahasiswa ───────────────────────────

export const useLiveStudents = (examId: string) => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Use refs for heartbeat & violation data to avoid dependency cycles
  // that cause RTDB listeners to be torn down and recreated
  const heartbeatsRef = useRef<Record<string, number>>({});
  const violationsMapRef = useRef<Record<string, ViolationLog>>({});
  // RTDB progress data (fallback when Firestore doesn't have progress/totalQuestions)
  const rtdbProgressRef = useRef<Record<string, { progress: number; totalQuestions: number }>>({});

  // Track which session IDs we have active RTDB listeners for
  const activeListenersRef = useRef<Record<string, Array<() => void>>>({});

  // Force re-render counter (replaces the old tick + separate heartbeats/violations state)
  const [, setRenderKey] = useState(0);
  const forceRender = useCallback(() => setRenderKey(k => k + 1), []);

  // 1. Listen exam_sessions — active + locked + kicked + submitted + completed
  useEffect(() => {
    if (!examId) { setLoading(false); return; }

    const q = query(
      collection(db, 'exam_sessions'),
      where('examId', '==', examId),
      where('status', 'in', ['active', 'locked', 'kicked', 'submitted', 'completed'])
    );
    const unsub = onSnapshot(q, (snap) => {
      const data = snap.docs.map(d => ({ sessionId: d.id, ...d.data() }));
      setSessions(data);
      setLoading(false);
    }, (err) => {
      console.error('Firestore exam_sessions error:', err);
      setLoading(false);
    });
    return () => unsub();
  }, [examId]);

  // 2. Incrementally subscribe to RTDB heartbeat + violation per session
  //    Only add/remove listeners when the set of session IDs actually changes,
  //    NOT on every Firestore snapshot (which was causing the flickering).
  useEffect(() => {
    if (sessions.length === 0) return;

    const currentSessionIds = new Set(sessions.map(s => s.sessionId));
    const previousSessionIds = new Set(Object.keys(activeListenersRef.current));

    // Subscribe to NEW sessions only
    sessions.forEach(s => {
      if (activeListenersRef.current[s.sessionId]) return; // already listening

      const unsubs: Array<() => void> = [];

      // Heartbeat + progress listener (listen to full node, not just last_seen)
      const hbRef = ref(rtdb, `live_sessions/${s.sessionId}`);
      const unsubHb = onValue(hbRef, (snap) => {
        if (snap.exists()) {
          const data = snap.val();
          if (data.last_seen) {
            heartbeatsRef.current[s.sessionId] = data.last_seen;
          }
          // Track progress from RTDB as fallback
          if (data.progress !== undefined || data.totalQuestions !== undefined) {
            rtdbProgressRef.current[s.sessionId] = {
              progress: data.progress ?? 0,
              totalQuestions: data.totalQuestions ?? 0,
            };
          }
          forceRender();
        }
      });
      unsubs.push(unsubHb);

      // Violation listener
      const vRef = ref(rtdb, `violation_stream/${s.sessionId}/${s.userId}`);
      const unsubVio = onValue(vRef, (snap) => {
        if (snap.exists()) {
          const vData = snap.val();
          violationsMapRef.current[s.sessionId] = {
            id: s.sessionId,
            userId: s.userId,
            nim: s.nim ?? s.userId,
            name: s.studentName ?? s.name ?? s.userId,
            platform: s.platform ?? 'android_apk',
            severity: vData.level >= 3 ? 'critical' : vData.level === 2 ? 'high' : vData.level === 1 ? 'medium' : 'low',
            detectionMethod: vData.last_violation || '',
            ...vData,
          };
          forceRender();
        }
      });
      unsubs.push(unsubVio);

      activeListenersRef.current[s.sessionId] = unsubs;
    });

    // Unsubscribe from sessions that no longer exist
    previousSessionIds.forEach(id => {
      if (!currentSessionIds.has(id)) {
        activeListenersRef.current[id]?.forEach(unsub => unsub());
        delete activeListenersRef.current[id];
        delete heartbeatsRef.current[id];
        delete violationsMapRef.current[id];
        delete rtdbProgressRef.current[id];
      }
    });
  }, [sessions, forceRender]);

  // Cleanup all RTDB listeners on unmount
  useEffect(() => {
    return () => {
      Object.values(activeListenersRef.current).forEach(unsubs =>
        unsubs.forEach(unsub => unsub())
      );
      activeListenersRef.current = {};
    };
  }, []);

  // 3. Periodic re-render for offline detection (every 5 seconds)
  useEffect(() => {
    const interval = setInterval(() => forceRender(), 5000);
    return () => clearInterval(interval);
  }, [forceRender]);

  const now = Date.now();

  const combinedStudents: StudentSession[] = sessions.map(s => {
    const hb = heartbeatsRef.current[s.sessionId] || 0;
    const isSubmitted = s.status === 'submitted' || s.status === 'completed';
    const isLocked = s.status === 'locked';   // iOS sedang mengerjakan
    const isActive = s.status === 'active';    // Android sedang mengerjakan

    // Online jika heartbeat dalam 45 detik terakhir
    // (increased from 35s to accommodate network delays and re-subscribe gaps)
    const hbAge = hb > 0 ? (now - hb) : Infinity;
    const isOnline = isSubmitted ? false : (
      hb > 0 && hbAge < 45000
    );

    // Fallback: jika heartbeat belum masuk tapi status active/locked, anggap online
    // selama < 60 detik sejak startTime
    const startMs = s.startTime?.toMillis ? s.startTime.toMillis() : 0;
    const isRecentlyStarted = startMs > 0 && (now - startMs) < 60000;
    const effectiveOnline = isOnline || (isRecentlyStarted && (isActive || isLocked));

    const v = violationsMapRef.current[s.sessionId];
    const studentName = s.studentName ?? '';
    const nim = s.nim ?? s.userId ?? '';
    const displayName = studentName || (s.name && s.name !== s.courseName ? s.name : nim);

    // Map status ke display status
    const displayStatus: 'active' | 'completed' | 'kicked' =
      isSubmitted ? 'completed' :
      isLocked ? 'active' :  // locked = iOS sedang mengerjakan, tampilkan sebagai active
      (s.status as any);

    return {
      sessionId: s.sessionId,
      userId: s.userId,
      nim,
      name: displayName,
      studentName,
      className: s.className ?? '',
      courseName: s.courseName ?? '',
      platform: (s.platform ?? 'android_apk') as 'android_apk' | 'ios_seb',
      status: displayStatus,
      online: effectiveOnline,
      level: v?.level || 0,
      lastViolation: v?.last_violation || '',
      progress: s.progress || s.answeredCount || s.totalAnswered || rtdbProgressRef.current[s.sessionId]?.progress || 0,
      totalQuestions: s.totalQuestions || rtdbProgressRef.current[s.sessionId]?.totalQuestions || 0,
      lastHeartbeat: hb,
    };
  });

  const allViolations = Object.values(violationsMapRef.current)
    .filter(v => v.level > 0)
    .sort((a, b) => b.timestamp - a.timestamp);

  return { students: combinedStudents, violations: allViolations, loading };
};

// ─── Commands ──────────────────────────────────────────────────

export const sendCommand = async (sessionId: string, command: 'WARN' | 'BLUR' | 'KILL' | 'RESET') => {
  try {
    const sessionRef = doc(db, 'exam_sessions', sessionId);
    const commandId = `${command}_${Date.now()}`;
    await updateDoc(sessionRef, {
      proctor_command: {
        command,
        sentAt: serverTimestamp(),
        id: commandId,
        processed: false,
      }
    });
    console.log(`✅ Command ${command} sent to session ${sessionId}`);
  } catch (err) {
    console.error('Failed to send command:', err);
    throw err;
  }
};

export const reactivateSession = async (sessionId: string) => {
  try {
    const sessionRef = doc(db, 'exam_sessions', sessionId);
    await updateDoc(sessionRef, {
      status: 'active',
      reactivated: true,
      reactivated_at: serverTimestamp(),
      ended_by: null,
      proctor_command: {
        command: 'RESET',
        sentAt: serverTimestamp(),
        id: `RESET_${Date.now()}`,
        processed: false,
      }
    });
    console.log(`✅ Session ${sessionId} reactivated`);
  } catch (err) {
    console.error('Failed to reactivate session:', err);
    throw err;
  }
};
