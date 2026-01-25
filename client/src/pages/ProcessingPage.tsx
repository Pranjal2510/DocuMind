import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { ProgressStepper, Step } from '@/components/ProgressStepper';
import { useExtraction } from '@/contexts/ExtractionContext';
import { useAuth } from '@/contexts/AuthContext';
import { DatabaseRecord } from '@/types/extraction';
import { FileText, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { documentApi, ExtractionSchema } from '@/lib/api/documents';

const processingSteps: Step[] = [
  { id: 'uploading', label: 'Uploading' },
  { id: 'ocr', label: 'OCR Processing' },
  { id: 'extracting', label: 'AI Extraction' },
  { id: 'ready', label: 'Ready for Review' },
];

export default function ProcessingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { uploadedFiles, schema, setExtractedRecords, setCurrentJob } = useExtraction();
  const { toast } = useToast();
  
  const [currentStep, setCurrentStep] = useState(0);
  const [extractedJson, setExtractedJson] = useState('');
  const [documentText, setDocumentText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [processingFile, setProcessingFile] = useState<string>('');
  
  // Track if processing has started to prevent double-execution
  const processingStarted = useRef(false);
  
  // Refs to store extraction results
  const extractionResults = useRef<{
    documentId: string;
    rawText: string;
    extractedJson: Record<string, unknown>;
    confidence: Record<string, number>;
    overallConfidence: number;
    fileName: string;
  }[]>([]);

  useEffect(() => {
    if (uploadedFiles.length === 0) {
      navigate('/upload');
      return;
    }

    // Prevent double-execution in React StrictMode
    if (processingStarted.current) return;
    processingStarted.current = true;

    // Start the real extraction process
    processDocuments();
  }, []); // Run once on mount

  const processDocuments = async () => {
    try {
      setError(null);
      const results: DatabaseRecord[] = [];
      
      // Convert schema to API format
      const apiSchema: ExtractionSchema = {
        fields: schema.map(field => ({
          name: field.name,
          type: field.type,
          description: `Extract ${field.name}`,
          required: field.required,
        })),
      };

      // Process each file
      for (let i = 0; i < uploadedFiles.length; i++) {
        const uploadedFile = uploadedFiles[i];
        setProcessingFile(uploadedFile.name);
        
        // Step 1: Upload and OCR
        setCurrentStep(1);
        setDocumentText(`Processing: ${uploadedFile.name}\n\nExtracting text with OCR...`);
        
        let ocrResult;
        try {
          ocrResult = await documentApi.extractText(uploadedFile.file);
          
          // Show preview of extracted text
          setDocumentText(ocrResult.preview_text || ocrResult.raw_text.slice(0, 1000));
          setCurrentStep(2);
        } catch (ocrError) {
          console.error('OCR failed:', ocrError);
          throw new Error(`OCR failed for ${uploadedFile.name}: ${ocrError instanceof Error ? ocrError.message : 'Unknown error'}`);
        }
        
        // Step 2: AI Extraction
        setDocumentText(prev => prev + '\n\n--- Extracting structured data with AI ---');
        
        let aiResult;
        try {
          aiResult = await documentApi.extractWithAI(
            ocrResult.document_id,
            ocrResult.raw_text,
            apiSchema
          );
          
          // Animate JSON appearing
          const jsonStr = JSON.stringify(aiResult.extracted_json, null, 2);
          animateJson(jsonStr);
          
          // Store extraction result for later
          extractionResults.current.push({
            documentId: ocrResult.document_id,
            rawText: ocrResult.raw_text,
            extractedJson: aiResult.extracted_json,
            confidence: aiResult.confidence,
            overallConfidence: aiResult.overall_confidence,
            fileName: uploadedFile.name,
          });
          
        } catch (aiError) {
          console.error('AI extraction failed:', aiError);
          throw new Error(`AI extraction failed for ${uploadedFile.name}: ${aiError instanceof Error ? aiError.message : 'Unknown error'}`);
        }
        
        // Create database record
        const record: DatabaseRecord = {
          id: ocrResult.document_id,
          data: aiResult.extracted_json as Record<string, string | number | boolean | null>,
          sourceFile: uploadedFile.name,
          confidence: Math.round(aiResult.overall_confidence * 100),
          validated: false,
        };
        
        results.push(record);
      }
      
      // Step 3: Ready for review
      setCurrentStep(3);
      setExtractedRecords(results);
      
      // Store job info for context
      setCurrentJob({
        id: crypto.randomUUID(),
        files: uploadedFiles,
        schema: schema,
        results: extractionResults.current.map((r) => ({
          id: r.documentId,
          fileName: r.fileName,
          status: 'completed' as const,
          fields: schema.map(field => ({
            fieldId: field.id,
            fieldName: field.name,
            value: r.extractedJson[field.name] as string | number | boolean | null,
            confidence: Math.round((r.confidence[field.name] || 0) * 100),
          })),
          rawText: r.rawText,
          createdAt: new Date(),
        })),
        status: 'ready',
        createdAt: new Date(),
      });
      
      // Success toast
      toast({
        title: 'Extraction Complete',
        description: `Successfully extracted data from ${results.length} document(s)`,
      });
      
      // Navigate to review after a short delay
      setTimeout(() => navigate('/review'), 1000);
      
    } catch (err) {
      console.error('Processing error:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      
      toast({
        title: 'Processing Failed',
        description: err instanceof Error ? err.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    }
  };
  
  const animateJson = (jsonStr: string) => {
    let charIndex = 0;
    const typeJson = setInterval(() => {
      if (charIndex <= jsonStr.length) {
        setExtractedJson(jsonStr.slice(0, charIndex));
        charIndex += 5;
      } else {
        clearInterval(typeJson);
        setExtractedJson(jsonStr);
      }
    }, 15);
  };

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
              {error ? 'An error occurred during processing' : 'AI is extracting structured data from your files'}
            </p>
            {processingFile && !error && (
              <p className="text-sm text-primary mt-2">Currently processing: {processingFile}</p>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <div className="card-elevated p-6 mb-8 border-destructive/50 bg-destructive/10">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-6 w-6 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-destructive mb-1">Processing Error</h3>
                  <p className="text-sm text-foreground">{error}</p>
                  <button 
                    onClick={() => navigate('/upload')}
                    className="mt-4 text-sm text-primary hover:underline"
                  >
                    ← Return to Upload
                  </button>
                </div>
              </div>
            </div>
          )}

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
                <h3 className="font-semibold text-foreground">Document Text (OCR)</h3>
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
                <div className={`w-2 h-2 rounded-full ${currentStep >= 2 ? 'bg-success animate-pulse' : 'bg-muted'}`} />
                <h3 className="font-semibold text-foreground">Extracted Data (AI)</h3>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 h-80 overflow-auto">
                {extractedJson ? (
                  <pre className="text-sm text-foreground whitespace-pre-wrap font-mono">
                    {extractedJson}
                    {currentStep < 3 && <span className="animate-pulse">|</span>}
                  </pre>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    {currentStep < 2 ? 'Waiting for OCR to complete...' : 'Extracting with AI...'}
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
