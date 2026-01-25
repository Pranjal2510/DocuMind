import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { GradientButton } from '@/components/ui/GradientButton';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { useExtraction } from '@/contexts/ExtractionContext';
import { useAuth } from '@/contexts/AuthContext';
import { Database, Check, ChevronDown, RotateCcw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import confetti from 'canvas-confetti';
import { documentApi } from '@/lib/api/documents';

const fieldTypeColors: Record<string, string> = {
  string: 'bg-primary/10 text-primary',
  number: 'bg-secondary/10 text-secondary',
  date: 'bg-success/10 text-success',
  currency: 'bg-warning/10 text-warning',
  email: 'bg-accent text-accent-foreground',
  phone: 'bg-muted text-muted-foreground',
  boolean: 'bg-destructive/10 text-destructive',
};

export default function PreviewPage() {
  const navigate = useNavigate();
  const { extractedRecords, schema, addInsertedRecords, resetExtraction, currentJob } = useExtraction();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedTable, setSelectedTable] = useState('auto-create');
  const [upsertMode, setUpsertMode] = useState(false);
  const [isInserting, setIsInserting] = useState(false);

  React.useEffect(() => {
    if (extractedRecords.length === 0) {
      navigate('/upload');
    }
  }, [extractedRecords, navigate]);

  const handleInsert = async () => {
    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to insert records.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsInserting(true);
    
    try {
      // Insert each record into the database
      for (const record of extractedRecords) {
        await documentApi.insert({
          document_id: record.id,
          extracted_json: record.data,
          user_id: user.id,
          file_name: record.sourceFile,
          raw_text_preview: currentJob?.results?.find(r => r.id === record.id)?.rawText?.slice(0, 500) || '',
          extraction_confidence: record.confidence / 100,
          schema_used: {
            fields: schema.map(s => ({
              name: s.name,
              type: s.type,
              required: s.required,
            })),
          },
        });
      }
      
      // Add to local history
      addInsertedRecords(extractedRecords);
      
      // Success animation
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3B82F6', '#8B5CF6', '#EC4899'],
      });

      toast({
        title: 'Records Inserted Successfully!',
        description: `${extractedRecords.length} record(s) have been added to the database.`,
      });

      setIsInserting(false);
      
      // Reset and navigate
      setTimeout(() => {
        resetExtraction();
        navigate('/records');
      }, 1500);
      
    } catch (error) {
      console.error('Insert failed:', error);
      toast({
        title: 'Insertion Failed',
        description: error instanceof Error ? error.message : 'Failed to insert records',
        variant: 'destructive',
      });
      setIsInserting(false);
    }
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
                Database Preview
              </h1>
              <p className="text-muted-foreground">
                Review the data before inserting into your database
              </p>
            </div>
            <StatusBadge status="completed" label="Ready to Insert" />
          </div>

          {/* Database Controls */}
          <div className="card-elevated p-6 mb-6 animate-fade-in">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3">
                <Database className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium text-foreground">Target Table:</span>
                <Select value={selectedTable} onValueChange={setSelectedTable}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto-create">
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4" />
                        Auto-create table
                      </span>
                    </SelectItem>
                    <SelectItem value="documents">documents</SelectItem>
                    <SelectItem value="invoices">invoices</SelectItem>
                    <SelectItem value="records">records</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  id="upsert"
                  checked={upsertMode}
                  onCheckedChange={setUpsertMode}
                />
                <Label htmlFor="upsert" className="text-sm text-foreground">
                  UPSERT Mode
                </Label>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-sm text-muted-foreground">
                  {extractedRecords.length} record{extractedRecords.length !== 1 ? 's' : ''} ready
                </span>
              </div>
            </div>
          </div>

          {/* Data Table Preview */}
          <div className="card-elevated overflow-hidden animate-fade-in" style={{ animationDelay: '100ms' }}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="p-4 text-left text-sm font-semibold text-foreground w-10">
                      <Check className="h-4 w-4 text-success" />
                    </th>
                    {schema.map(field => (
                      <th key={field.id} className="p-4 text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{field.name}</span>
                          <span className={cn(
                            'px-2 py-0.5 rounded-full text-xs font-medium',
                            fieldTypeColors[field.type] || 'bg-muted text-muted-foreground'
                          )}>
                            {field.type}
                          </span>
                        </div>
                      </th>
                    ))}
                    <th className="p-4 text-left text-sm font-semibold text-foreground">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {extractedRecords.map((record, index) => (
                    <tr
                      key={record.id}
                      className={cn(
                        'border-b border-border hover:bg-muted/30 transition-colors',
                        index % 2 === 0 ? 'bg-background' : 'bg-muted/10'
                      )}
                    >
                      <td className="p-4">
                        <div className="w-6 h-6 rounded-full bg-success/10 flex items-center justify-center">
                          <Check className="h-4 w-4 text-success" />
                        </div>
                      </td>
                      {schema.map(field => (
                        <td key={field.id} className="p-4 text-sm text-foreground">
                          {String(record.data[field.name] ?? '-')}
                        </td>
                      ))}
                      <td className="p-4 text-sm text-muted-foreground">
                        {record.sourceFile}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between mt-8">
            <Button variant="outline" onClick={() => navigate('/review')}>
              <RotateCcw className="h-4 w-4 mr-2" />
              Back to Review
            </Button>
            <GradientButton
              size="lg"
              icon={<Database className="h-5 w-5" />}
              onClick={handleInsert}
              loading={isInserting}
            >
              {isInserting ? 'Inserting...' : 'Insert into Database'}
            </GradientButton>
          </div>
        </div>
      </main>
    </div>
  );
}
