import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Hero from '../components/brief/Hero';
import RequestTextarea from '../components/brief/RequestTextarea';
import CharacterCount from '../components/brief/CharacterCount';
import OutcomeCard from '../components/brief/OutcomeCard';
import { DEMO_REQUEST, DEMO_CONFIRMED, DEMO_UNCLEAR, DEMO_MISSING } from '../utils/demoData';

/**
 * New Brief page — the entry point. Hero section, request input with character
 * count, Load Example / Analyse actions, and outcome cards preview.
 */
export default function NewBrief() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [isAnalysing, setIsAnalysing] = useState(false);

  const handleLoadExample = () => setValue(DEMO_REQUEST);

  const handleAnalyse = () => {
    if (!value.trim()) return;
    setIsAnalysing(true);
    // Simulate analysis delay for demo purposes
    setTimeout(() => {
      setIsAnalysing(false);
      navigate('/analysis', { state: { request: value } });
    }, 1200);
  };

  return (
    <>
      <Hero />

      <div className="max-w-4xl mx-auto px-4 md:px-8 space-y-10">
        {/* Input card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-indigo/10 flex items-center justify-center text-indigo font-semibold text-sm">
              1
            </div>
            <h2 className="text-lg font-bold text-ink">Paste client request</h2>
          </div>
          <RequestTextarea
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onLoadExample={handleLoadExample}
            onAnalyse={handleAnalyse}
            isAnalysing={isAnalysing}
            disabled={isAnalysing}
          />
          <CharacterCount value={value} />
        </div>

        {/* Outcome cards preview */}
        <div className="grid md:grid-cols-3 gap-6">
          <OutcomeCard
            type="confirmed"
            count={DEMO_CONFIRMED.length}
            label="Clearly stated requirements"
            evidenceList={DEMO_CONFIRMED.map((c) => c.evidence)}
          />
          <OutcomeCard
            type="unclear"
            count={DEMO_UNCLEAR.length}
            label="Needs client clarification"
            evidenceList={DEMO_UNCLEAR.map((u) => u.evidence)}
          />
          <OutcomeCard
            type="missing"
            count={DEMO_MISSING.length}
            label="Information to confirm"
          />
        </div>

        {/* How it works */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 rounded-lg bg-indigo/10 flex items-center justify-center text-indigo font-semibold text-sm">
              2
            </div>
            <h2 className="text-lg font-bold text-ink">What you get</h2>
          </div>
          <div className="text-muted max-w-xl">
            A structured breakdown with confirmed requirements, unclear items
            flagged for clarification, missing information listed, and
            prioritized client questions — ready to turn into a project brief.
          </div>
        </section>
      </div>
    </>
  );
}
