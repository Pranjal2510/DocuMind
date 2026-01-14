import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Brain, ShieldCheck, Database, ArrowRight, Sparkles, Play } from 'lucide-react';
import { GradientButton } from '@/components/ui/GradientButton';
import { FeatureCard } from '@/components/ui/FeatureCard';
import { Button } from '@/components/ui/button';
import { Navbar } from '@/components/Navbar';
import { useAuth } from '@/contexts/AuthContext';

const features = [
  {
    icon: FileText,
    title: 'Multi-format Upload',
    description: 'Support for PDF, DOCX, and images. Upload single files or batch process entire folders.',
  },
  {
    icon: Brain,
    title: 'LLM-based Extraction',
    description: 'Advanced AI models intelligently extract structured data from unstructured documents.',
  },
  {
    icon: ShieldCheck,
    title: 'Human-in-the-Loop',
    description: 'Review, validate, and correct AI extractions before inserting into your database.',
  },
  {
    icon: Database,
    title: 'Database Integration',
    description: 'Direct insertion into your database with auto-schema detection and UPSERT support.',
  },
];

const steps = [
  { number: 1, title: 'Upload', description: 'Drop your documents and define your schema' },
  { number: 2, title: 'Extract', description: 'AI processes and extracts structured data' },
  { number: 3, title: 'Validate', description: 'Review, edit, and insert into database' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const startButtonPath = isAuthenticated ? '/upload' : '/signup';

  return (
    <div className="min-h-screen gradient-hero-bg">
      <Navbar />
      
      {/* Floating background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl floating-animation" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/5 rounded-full blur-3xl floating-animation-delayed" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/30 rounded-full blur-3xl" />
      </div>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4">
        <div className="container mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent rounded-full mb-8 animate-fade-in">
            <Sparkles className="h-4 w-4 text-secondary" />
            <span className="text-sm font-medium text-secondary">Powered by AI Intelligence</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-foreground mb-6 leading-tight animate-slide-up">
            Transform Unstructured Documents into{' '}
            <span className="gradient-text">Clean, Query-Ready Databases</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-slide-up" style={{ animationDelay: '100ms' }}>
            AI-powered extraction, validation, and database insertion using advanced LLMs. 
            From PDFs to structured data in minutes.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
            <Link to={startButtonPath}>
              <GradientButton size="lg" icon={<ArrowRight className="h-5 w-5" />}>
                {isAuthenticated ? 'Start Extracting' : 'Get Started'}
              </GradientButton>
            </Link>
            {!isAuthenticated && (
              <Link to="/login">
                <Button variant="outline" size="lg" className="gap-2">
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="relative py-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Everything You Need</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A complete pipeline from document ingestion to database insertion, with AI doing the heavy lifting.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <FeatureCard
                key={feature.title}
                {...feature}
                delay={index * 100}
              />
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative py-20 px-4 bg-muted/30">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">How It Works</h2>
            <p className="text-muted-foreground">Three simple steps to transform your documents</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <div key={step.number} className="relative text-center animate-fade-in" style={{ animationDelay: `${index * 150}ms` }}>
                <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center mx-auto mb-4 text-2xl font-bold text-primary-foreground">
                  {step.number}
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm">{step.description}</p>
                
                {index < steps.length - 1 && (
                  <ArrowRight className="hidden md:block absolute top-8 -right-4 h-6 w-6 text-muted-foreground/50" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 px-4">
        <div className="container mx-auto max-w-3xl">
          <div className="card-elevated-lg p-10 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              Ready to Transform Your Documents?
            </h2>
            <p className="text-muted-foreground mb-8">
              Join thousands of teams using DocuMind AI to automate their document processing
            </p>
            <Link to={startButtonPath}>
              <GradientButton size="lg" icon={<Sparkles className="h-5 w-5" />}>
                {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}
              </GradientButton>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-8 px-4 border-t border-border">
        <div className="container mx-auto text-center">
          <p className="text-sm text-muted-foreground">
            "Turn messy documents into structured data — powered by LLM intelligence."
          </p>
        </div>
      </footer>
    </div>
  );
}
