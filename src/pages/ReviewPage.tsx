import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { ConfidenceIndicator } from '@/components/ConfidenceIndicator';
import { GradientButton } from '@/components/ui/GradientButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useExtraction } from '@/contexts/ExtractionContext';
import { FileText, RefreshCw, Check, AlertTriangle, Eye, Code } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ReviewPage() {
  const navigate = useNavigate();
  const { extractedRecords, updateRecord, schema } = useExtraction();
  const [selectedRecord, setSelectedRecord] = useState(0);
  const [viewMode, setViewMode] = useState<'form' | 'json'>('form');

  React.useEffect(() => {
    if (extractedRecords.length === 0) {
      navigate('/upload');
    }
  }, [extractedRecords, navigate]);

  const currentRecord = extractedRecords[selectedRecord];

  if (!currentRecord) {
    return null;
  }

  const handleFieldUpdate = (fieldName: string, value: string | number | boolean) => {
    const updatedData = { ...currentRecord.data, [fieldName]: value };
    updateRecord(currentRecord.id, { data: updatedData, validated: true });
  };

  const handleReaskAI = (fieldName: string) => {
    // Simulate AI re-extraction
    console.log('Re-asking AI for field:', fieldName);
  };

  const getFieldConfidence = (fieldName: string): number => {
    // Simulate per-field confidence
    return Math.floor(Math.random() * 40) + 60;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Review & Edit
              </h1>
              <p className="text-muted-foreground">
                Verify AI extractions and make corrections before inserting
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Record {selectedRecord + 1} of {extractedRecords.length}
              </span>
            </div>
          </div>

          {/* Record Navigation */}
          {extractedRecords.length > 1 && (
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
              {extractedRecords.map((record, index) => (
                <button
                  key={record.id}
                  onClick={() => setSelectedRecord(index)}
                  className={cn(
                    'px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all',
                    index === selectedRecord
                      ? 'gradient-bg text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  )}
                >
                  {record.sourceFile}
                </button>
              ))}
            </div>
          )}

          {/* Main Content - Split View */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Document Preview */}
            <div className="card-elevated p-6 animate-fade-in">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Original Document</h3>
              </div>
              <div className="bg-muted/50 rounded-xl p-4 h-[500px] overflow-auto">
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Source: <span className="text-foreground font-medium">{currentRecord.sourceFile}</span>
                  </p>
                  <div className="p-4 bg-accent/50 rounded-lg border-l-4 border-primary">
                    <p className="text-sm text-foreground">
                      Document content preview would appear here with highlighted extracted sections.
                    </p>
                  </div>
                  {schema.map(field => (
                    <div key={field.id} className="p-3 bg-background rounded-lg border border-border">
                      <span className="text-xs text-muted-foreground">{field.name}:</span>
                      <p className="text-sm text-foreground font-medium mt-1">
                        {String(currentRecord.data[field.name] || 'Not found')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Editable Fields */}
            <div className="card-elevated p-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-foreground">Extracted Fields</h3>
                <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                  <button
                    onClick={() => setViewMode('form')}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                      viewMode === 'form' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('json')}
                    className={cn(
                      'px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                      viewMode === 'json' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    <Code className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="h-[500px] overflow-auto">
                {viewMode === 'form' ? (
                  <div className="space-y-4">
                    {/* Overall Confidence */}
                    <div className="flex items-center justify-between p-3 bg-muted/50 rounded-xl">
                      <span className="text-sm font-medium text-foreground">Overall Confidence</span>
                      <ConfidenceIndicator confidence={currentRecord.confidence} showLabel size="md" />
                    </div>

                    {/* Field Editors */}
                    {schema.map(field => {
                      const fieldConfidence = getFieldConfidence(field.name);
                      const isLowConfidence = fieldConfidence < 70;
                      
                      return (
                        <div
                          key={field.id}
                          className={cn(
                            'p-4 rounded-xl border transition-all',
                            isLowConfidence
                              ? 'border-warning/50 bg-warning/5'
                              : 'border-border bg-muted/30'
                          )}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-foreground">{field.name}</span>
                              {field.required && (
                                <span className="text-xs text-destructive">*</span>
                              )}
                              {isLowConfidence && (
                                <AlertTriangle className="h-4 w-4 text-warning" />
                              )}
                            </div>
                            <ConfidenceIndicator confidence={fieldConfidence} size="sm" />
                          </div>
                          
                          <div className="flex gap-2">
                            <Input
                              value={String(currentRecord.data[field.name] || '')}
                              onChange={(e) => handleFieldUpdate(field.name, e.target.value)}
                              className="flex-1"
                            />
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleReaskAI(field.name)}
                              className="shrink-0"
                            >
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <pre className="text-sm font-mono bg-muted/50 rounded-xl p-4 overflow-auto h-full">
                    {JSON.stringify(currentRecord.data, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between mt-8">
            <Button variant="outline" onClick={() => navigate('/upload')}>
              Back to Upload
            </Button>
            <GradientButton
              icon={<Check className="h-5 w-5" />}
              onClick={() => navigate('/preview')}
            >
              Preview Database Table
            </GradientButton>
          </div>
        </div>
      </main>
    </div>
  );
}
