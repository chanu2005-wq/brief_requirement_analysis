import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function Hero() {
  return (
    <div className="bg-navy rounded-2xl p-8 md:p-12 overflow-hidden relative">
      <div className="absolute top-0 right-0 -mr-12 -mt-12 opacity-10">
        <svg width="200" height="200" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="90" stroke="#7C3AED" strokeWidth="4" />
        </svg>
      </div>
      <div className="relative z-10 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo/10 text-indigo text-xs font-semibold mb-6">
          <Sparkles size={14} />
          AI-Powered Project Brief Generator
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-white leading-tight mb-6">
          Turn client requests into<br />
          structured project briefs
        </h1>
        <p className="text-muted text-lg md:text-xl mb-8 max-w-lg leading-relaxed">
          Paste an unclear client project request and get a structured, editable
          project brief with confirmed requirements, clarification questions, and
          missing information flagged.
        </p>
        <Link
          to="/"
          className="flex items-center gap-2 px-6 py-3 bg-indigo text-white rounded-lg font-semibold hover:bg-indigo/90 transition-colors"
        >
          Start a new brief <ArrowRight size={18} />
        </Link>
      </div>
    </div>
  );
}
