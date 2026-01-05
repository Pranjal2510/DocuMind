import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { ProgressStepper, Step } from '@/components/ProgressStepper';
import { useExtraction } from '@/contexts/ExtractionContext';
import { DatabaseRecord } from '@/types/extraction';
import { FileText, Loader2 } from 'lucide-react';

const processingSteps: Step[] = [
  { id: 'ingesting', label: 'Ingesting' },
  { id: 'extracting', label: 'Extracting' },
  { id: 'validating', label: 'Validating' },
  { id: 'ready', label: 'Ready for Review' },
];

// Mock extracted data generator
function generateMockExtraction(schema: { name: string; type: string }[], fileName: string): DatabaseRecord {
  const data: Record<string, string | number | boolean | null> = {};
  
  schema.forEach(field => {
    switch (field.type) {
      case 'string':
        data[field.name] = `Sample ${field.name} Value`;
        break;
      case 'number':
        data[field.name] = Math.floor(Math.random() * 1000);
        break;
      case 'date':
        data[field.name] = new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'currency':
        data[field.name] = parseFloat((Math.random() * 10000).toFixed(2));
        break;
      case 'email':
        data[field.name] = 'sample@example.com';
        break;
      case 'phone':
        data[field.name] = '+1 (555) 123-4567';
        break;
      case 'boolean':
        data[field.name] = Math.random() > 0.5;
        break;
      default:
        data[field.name] = `Value for ${field.name}`;
    }
  });

  return {
    id: crypto.randomUUID(),
    data,
    sourceFile: fileName,
    confidence: Math.floor(Math.random() * 30) + 70, // 70-100%
    validated: false,
  };
}

export default function ProcessingPage() {
  const navigate = useNavigate();
  const { uploadedFiles, schema, setExtractedRecords, setCurrentJob } = useExtraction();
  const [currentStep, setCurrentStep] = useState(0);
  const [extractedJson, setExtractedJson] = useState('');
  const [documentText, setDocumentText] = useState('');

  useEffect(() => {
    if (uploadedFiles.length === 0) {
      navigate('/upload');
      return;
    }

    // Simulate processing steps
    const stepDurations = [1500, 2500, 1500, 500];
    let stepIndex = 0;

    const runStep = () => {
      if (stepIndex < stepDurations.length) {
        setTimeout(() => {
          setCurrentStep(stepIndex + 1);
          stepIndex++;
          
          // Simulate document text appearing during ingestion
          if (stepIndex === 1) {
            setDocumentText(`Document: ${uploadedFiles[0]?.name}\n\nLoading document content...\n\nAnalyzing structure and text regions...`);
          }
          
          // Simulate JSON generation during extraction
          if (stepIndex === 2) {
            const mockRecords = uploadedFiles.map(file => 
              generateMockExtraction(schema, file.name)
            );
            setExtractedRecords(mockRecords);
            
            // Animate JSON appearing
            const jsonStr = JSON.stringify(mockRecords[0]?.data || {}, null, 2);
            let charIndex = 0;
            const typeJson = setInterval(() => {
              if (charIndex <= jsonStr.length) {
                setExtractedJson(jsonStr.slice(0, charIndex));
                charIndex += 3;
              } else {
                clearInterval(typeJson);
              }
            }, 20);
          }
          
          // Navigate to review when complete
          if (stepIndex >= stepDurations.length) {
            setTimeout(() => navigate('/review'), 500);
          } else {
            runStep();
          }
        }, stepDurations[stepIndex]);
      }
    };

    runStep();

    return () => {
      // Cleanup
    };
  }, [uploadedFiles, schema, navigate, setExtractedRecords, setCurrentJob]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-3xl font-bold text-foreground mb-3">
              Processing Your Documents
            </h1>
            <p className="text-muted-foreground">
              AI is extracting structured data from your files
            </p>
          </div>

          {/* Progress Stepper */}
          <div className="card-elevated p-6 mb-8">
            <ProgressStepper steps={processingSteps} currentStep={currentStep} />
          </div>

          {/* Split View: Document Preview & JSON Generation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Document Preview */}
            <div className="card-elevated p-6 animate-fade-in">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Document Preview</h3>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 h-80 overflow-auto">
                {documentText ? (
                  <pre className="text-sm text-foreground whitespace-pre-wrap font-mono">
                    {documentText}
                  </pre>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
              </div>
            </div>

            {/* JSON Generation */}
            <div className="card-elevated p-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                <h3 className="font-semibold text-foreground">Extracted Data</h3>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 h-80 overflow-auto">
                {extractedJson ? (
                  <pre className="text-sm text-foreground whitespace-pre-wrap font-mono">
                    {extractedJson}
                    <span className="animate-pulse">|</span>
                  </pre>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    Waiting for extraction...
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Processing Info */}
          <div className="mt-8 text-center text-sm text-muted-foreground">
            <p>Processing {uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''} with {schema.length} fields</p>
          </div>
        </div>
      </main>
    </div>
  );
}
