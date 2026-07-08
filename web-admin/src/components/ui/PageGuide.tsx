import { Info } from 'lucide-react';

interface Props {
  text: string;
}

export const PageGuide = ({ text }: Props) => {
  return (
    <div className="mb-6 bg-blue-50/80 border border-blue-100 rounded-xl p-4 flex items-start gap-3 shadow-sm">
      <div className="mt-0.5 text-blue-600 shrink-0">
        <Info size={20} />
      </div>
      <p className="text-sm text-blue-800 leading-relaxed font-medium">
        {text}
      </p>
    </div>
  );
};
