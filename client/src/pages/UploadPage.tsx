import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { FileDropzone } from '@/components/FileDropzone';
import { SchemaBuilder } from '@/components/SchemaBuilder';
import { GradientButton } from '@/components/ui/GradientButton';
import { useExtraction } from '@/contexts/ExtractionContext';
import { Sparkles, HelpCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export default function UploadPage() {
  const navigate = useNavigate();
  const {
    uploadedFiles,
    addFiles,
    removeFile,
    schema,
    setSchema,
    addField,
    removeField,
    updateField,
  } = useExtraction();

  const handleExtract = () => {
    if (uploadedFiles.length === 0) return;
    navigate('/processing');
  };

  const canExtract = uploadedFiles.length > 0 && schema.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-foreground mb-3">
              Upload & Define Schema
            </h1>
            <p className="text-muted-foreground">
              Upload your documents and define the schema for data extraction
            </p>
          </div>

          {/* Main Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Upload Section */}
            <div className="card-elevated p-6 animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground">Documents</h2>
                <span className="text-sm text-muted-foreground">
                  {uploadedFiles.length} file{uploadedFiles.length !== 1 ? 's' : ''} selected
                </span>
              </div>
              <FileDropzone
                uploadedFiles={uploadedFiles}
                onFilesAdded={addFiles}
                onRemoveFile={removeFile}
              />
            </div>

            {/* Schema Section */}
            <div className="card-elevated p-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
              <SchemaBuilder
                schema={schema}
                onAddField={addField}
                onRemoveField={removeField}
                onUpdateField={updateField}
                onSetSchema={setSchema}
              />
            </div>
          </div>

          {/* Extract Button */}
          <div className="flex flex-col items-center mt-10 gap-4 animate-fade-in" style={{ animationDelay: '200ms' }}>
            <GradientButton
              size="lg"
              icon={<Sparkles className="h-5 w-5" />}
              onClick={handleExtract}
              disabled={!canExtract}
            >
              Extract with AI
            </GradientButton>
            
            {!canExtract && (
              <p className="text-sm text-muted-foreground">
                {uploadedFiles.length === 0 
                  ? 'Upload at least one document to continue'
                  : 'Add at least one schema field to continue'}
              </p>
            )}
          </div>

          {/* Floating Helper */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="fixed bottom-6 right-6 w-12 h-12 rounded-full gradient-bg flex items-center justify-center shadow-lg hover:scale-110 transition-transform">
                <HelpCircle className="h-6 w-6 text-primary-foreground" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-[250px]">
              <p className="font-medium mb-1">Need help defining schema?</p>
              <p className="text-xs text-muted-foreground">
                Define the fields you want to extract from your documents. 
                The AI will automatically find and extract matching data.
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
      </main>
    </div>
  );
}
