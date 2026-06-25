import { AdminLayout } from '../components/layout/AdminLayout';

export const PlaceholderPage = ({ title }: { title: string }) => {
  return (
    <AdminLayout>
      <div className="flex flex-col items-center justify-center h-full text-slate-500">
        <h1 className="text-2xl font-bold mb-2 text-slate-800">{title}</h1>
        <p>Halaman ini sedang dalam tahap pengembangan sesuai dengan desain sistem baru.</p>
      </div>
    </AdminLayout>
  );
};
