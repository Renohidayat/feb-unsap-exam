import { useState } from 'react';
import type { StudentSession } from '../../hooks/useMonitor';
import {
  AlertTriangle, EyeOff, XCircle, Smartphone,
  MonitorSmartphone, Loader2, RotateCcw, PlayCircle
} from 'lucide-react';

interface Props {
  student: StudentSession;
  onCommand: (sessionId: string, command: 'WARN' | 'BLUR' | 'KILL' | 'RESET') => Promise<void>;
  onReactivate: (sessionId: string) => Promise<void>;
}

export const StudentTableRow = ({ student, onCommand, onReactivate }: Props) => {
  const [sending, setSending] = useState<'WARN' | 'BLUR' | 'KILL' | 'RESET' | 'REACTIVATE' | null>(null);

  const isKicked = student.status === 'kicked';
  const isCompleted = student.status === 'completed';
  const isOffline = !student.online && !isKicked && !isCompleted;

  const handleCommand = async (command: 'WARN' | 'BLUR' | 'KILL' | 'RESET') => {
    if (sending) return;
    setSending(command);
    try {
      await onCommand(student.sessionId, command);
    } catch {
      alert(`Gagal mengirim perintah ${command}. Periksa koneksi internet.`);
    } finally {
      setSending(null);
    }
  };

  const handleReactivate = async () => {
    if (sending) return;
    if (!window.confirm(
      `Aktifkan kembali sesi ujian untuk ${student.name || student.nim}?\n` +
      `Mahasiswa harus membuka ulang aplikasi untuk melanjutkan.`
    )) return;
    setSending('REACTIVATE');
    try {
      await onReactivate(student.sessionId);
    } catch {
      alert('Gagal mengaktifkan kembali sesi. Periksa koneksi internet.');
    } finally {
      setSending(null);
    }
  };

  const getRowClass = () => {
    if (isKicked) return 'bg-red-50 text-red-800';
    if (isCompleted) return 'bg-blue-50 text-blue-800';
    if (isOffline) return 'bg-gray-50 text-gray-500';
    switch (student.level) {
      case 1: return 'bg-yellow-50 border-l-4 border-yellow-400';
      case 2: return 'bg-orange-50 border-l-4 border-orange-500';
      case 3: return 'bg-red-50 border-l-4 border-red-600';
      default: return 'hover:bg-slate-50 border-l-4 border-emerald-400';
    }
  };

  const getStatusBadge = () => {
    if (isKicked)    return <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-semibold">🔴 Dikeluarkan</span>;
    if (isCompleted) return <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">✅ Selesai</span>;
    if (isOffline)   return <span className="px-2 py-0.5 bg-gray-200 text-gray-600 rounded-full text-xs font-semibold">⚫ Offline</span>;
    if (student.level === 0) return <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-semibold">🟢 Normal</span>;
    if (student.level === 1) return <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">🟡 Peringatan</span>;
    if (student.level === 2) return <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full text-xs font-semibold">🟠 Blur Aktif</span>;
    return <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-semibold">🔴 Kritis</span>;
  };

  const canReset = student.level > 0 && student.level < 3 && !isKicked && !isCompleted && !isOffline;

  const ActionButton = ({
    cmd, icon, colorClass, title, disabled,
  }: {
    cmd: 'WARN' | 'BLUR' | 'KILL' | 'RESET';
    icon: React.ReactNode;
    colorClass: string;
    title: string;
    disabled: boolean;
  }) => (
    <button
      onClick={() => handleCommand(cmd)}
      disabled={disabled || !!sending}
      className={`p-1.5 ${colorClass} rounded disabled:opacity-40 transition`}
      title={title}
    >
      {sending === cmd ? <Loader2 size={16} className="animate-spin" /> : icon}
    </button>
  );

  return (
    <tr className={`border-b transition-colors duration-200 ${getRowClass()}`}>

      {/* NIM + Kelas + Platform */}
      <td className="p-3">
        <div className="font-mono font-bold text-sm text-slate-800">{student.nim || student.userId}</div>
        {student.className && (
          <div className="text-xs text-slate-500 mt-0.5">🏫 {student.className}</div>
        )}
        <div className="flex items-center gap-1 text-xs mt-0.5">
          {student.platform === 'ios_seb'
            ? <><MonitorSmartphone size={11} className="text-blue-500" /><span className="text-blue-500">iOS SEB</span></>
            : <><Smartphone size={11} className="text-emerald-500" /><span className="text-emerald-500">Android</span></>
          }
        </div>
      </td>

      {/* Nama Mahasiswa */}
      <td className="p-3">
        <div className="font-medium text-sm text-slate-800">
          {student.name || student.studentName || <span className="text-slate-400 italic">—</span>}
        </div>
        {student.courseName && (
          <div className="text-xs text-slate-400 mt-0.5 truncate max-w-[160px]" title={student.courseName}>
            📖 {student.courseName}
          </div>
        )}
      </td>

      {/* Status */}
      <td className="p-3">{getStatusBadge()}</td>

      {/* Progress */}
      <td className="p-3 text-center">
        <div className="text-sm font-semibold text-slate-700">
          {student.progress}/{student.totalQuestions}
        </div>
        {student.totalQuestions > 0 && (
          <div className="w-full bg-slate-200 rounded-full h-1 mt-1">
            <div
              className="bg-blue-500 h-1 rounded-full transition-all"
              style={{ width: `${Math.min(100, (student.progress / student.totalQuestions) * 100)}%` }}
            />
          </div>
        )}
      </td>

      {/* Violation Level */}
      <td className="p-3 text-center">
        {student.level > 0
          ? <span className={`font-bold text-sm ${student.level >= 3 ? 'text-red-600' : student.level === 2 ? 'text-orange-500' : 'text-yellow-600'}`}>
              {student.level}
            </span>
          : <span className="text-slate-300">—</span>
        }
      </td>

      {/* Aksi */}
      <td className="p-3 text-right">
        {isKicked ? (
          <button
            onClick={handleReactivate}
            disabled={!!sending}
            className="px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded disabled:opacity-40 transition inline-flex items-center gap-1.5 text-sm font-medium"
            title="Aktifkan kembali sesi ujian"
          >
            {sending === 'REACTIVATE' ? <Loader2 size={14} className="animate-spin" /> : <PlayCircle size={14} />}
            Aktifkan
          </button>
        ) : (
          <div className="flex items-center justify-end gap-1">
            <ActionButton cmd="WARN"  icon={<AlertTriangle size={16} />} colorClass="bg-yellow-50 text-yellow-600 hover:bg-yellow-100" title="Kirim Peringatan" disabled={isCompleted || isOffline} />
            <ActionButton cmd="BLUR"  icon={<EyeOff size={16} />}        colorClass="bg-orange-50 text-orange-600 hover:bg-orange-100" title="Blur Layar"       disabled={isCompleted || isOffline} />
            <ActionButton cmd="KILL"  icon={<XCircle size={16} />}       colorClass="bg-red-50 text-red-600 hover:bg-red-100"          title="Keluarkan Paksa" disabled={isCompleted} />
            <ActionButton cmd="RESET" icon={<RotateCcw size={16} />}     colorClass="bg-emerald-50 text-emerald-600 hover:bg-emerald-100" title="Reset ke Normal" disabled={!canReset} />
          </div>
        )}
      </td>
    </tr>
  );
};
