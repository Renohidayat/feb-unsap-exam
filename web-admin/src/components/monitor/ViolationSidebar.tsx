import type { ViolationLog } from '../../hooks/useMonitor';
import { AlertOctagon, Smartphone, MonitorSmartphone } from 'lucide-react';

interface Props {
  violations: ViolationLog[];
}

export const ViolationSidebar = ({ violations }: Props) => {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'border-yellow-300 bg-yellow-50 text-yellow-800';
      case 'medium': return 'border-orange-300 bg-orange-50 text-orange-800';
      case 'high': return 'border-red-400 bg-red-50 text-red-800';
      case 'critical': return 'border-red-600 bg-red-100 text-red-900 font-bold';
      default: return 'border-gray-300 bg-gray-50';
    }
  };

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col h-80 lg:h-full shrink-0">
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <AlertOctagon size={18} className="text-red-500" />
          Log Pelanggaran
        </h3>
        <span className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded-full font-bold">
          {violations.length}
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {violations.length === 0 ? (
          <div className="text-center text-slate-400 py-10 text-sm">
            Belum ada pelanggaran terdeteksi
          </div>
        ) : (
          violations.map((v) => (
            <div key={v.id} className={`p-3 rounded-lg border-l-4 text-sm shadow-sm ${getSeverityColor(v.severity ?? 'low')}`}>
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold">{v.nim}</span>
                <span className="text-xs opacity-75">{formatTime(v.timestamp)}</span>
              </div>
              <div className="font-medium truncate">{v.name}</div>
              <div className="mt-2 text-xs font-mono bg-white/50 p-1 rounded">
                {v.detectionMethod}
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs opacity-75">
                {(v.platform ?? '').includes('android') ? <Smartphone size={12} /> : <MonitorSmartphone size={12} />}
                <span className="uppercase">{(v.platform ?? '').replace('_apk', '').replace('_seb', '')}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
