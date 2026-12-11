import { Link } from 'react-router-dom';
import { Zap, Users, FileText } from 'lucide-react';
import Card from '../ui/Card';

const FEATURES = [
  {
    icon: <Zap size={20} className="text-indigo" />,
    title: 'Extract requirements',
    desc: 'Identify confirmed, unclear, and missing requirements from any client request.',
  },
  {
    icon: <Users size={20} className="text-indigo" />,
    title: 'Clarify with clients',
    desc: 'Generate prioritized clarification questions to close information gaps.',
  },
  {
    icon: <FileText size={20} className="text-indigo" />,
    title: 'Generate briefs',
    desc: 'Produce an editable project brief ready to share with stakeholders.',
  },
];

export default function HowItWorks() {
  return (
    <section className="py-16">
      <div className="text-center mb-12">
        <h2 className="text-2xl md:text-3xl font-bold text-ink mb-4">How it works</h2>
        <p className="text-muted max-w-2xl mx-auto">From vague request to clear brief in three steps.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {FEATURES.map((feature, i) => (
          <Card key={i} className="text-center p-8 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-lg bg-indigo/10 flex items-center justify-center mx-auto mb-4">
              {feature.icon}
            </div>
            <h3 className="text-lg font-bold text-ink mb-2">{feature.title}</h3>
            <p className="text-muted text-sm">{feature.desc}</p>
          </Card>
        ))}
      </div>
      <div className="mt-12 text-center">
        <Link to="/" className="text-indigo font-semibold hover:underline">
          Start a new brief
        </Link>
      </div>
    </section>
  );
}
