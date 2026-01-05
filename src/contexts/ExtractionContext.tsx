import React, { createContext, useContext, useState, ReactNode } from 'react';
import { SchemaField, UploadedFile, ExtractionJob, ExtractedField, DatabaseRecord } from '@/types/extraction';

interface ExtractionContextType {
  // Upload state
  uploadedFiles: UploadedFile[];
  setUploadedFiles: (files: UploadedFile[]) => void;
  addFiles: (files: UploadedFile[]) => void;
  removeFile: (id: string) => void;
  
  // Schema state
  schema: SchemaField[];
  setSchema: (schema: SchemaField[]) => void;
  addField: (field: SchemaField) => void;
  removeField: (id: string) => void;
  updateField: (id: string, updates: Partial<SchemaField>) => void;
  
  // Extraction job state
  currentJob: ExtractionJob | null;
  setCurrentJob: (job: ExtractionJob | null) => void;
  
  // Extracted data (after processing)
  extractedRecords: DatabaseRecord[];
  setExtractedRecords: (records: DatabaseRecord[]) => void;
  updateRecord: (id: string, updates: Partial<DatabaseRecord>) => void;
  
  // Inserted records history
  insertedRecords: DatabaseRecord[];
  addInsertedRecords: (records: DatabaseRecord[]) => void;
  
  // Reset
  resetExtraction: () => void;
}

const ExtractionContext = createContext<ExtractionContextType | undefined>(undefined);

export function ExtractionProvider({ children }: { children: ReactNode }) {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [schema, setSchema] = useState<SchemaField[]>([
    { id: '1', name: 'Name', type: 'string', required: true },
    { id: '2', name: 'Date', type: 'date', required: false },
    { id: '3', name: 'Amount', type: 'currency', required: false },
  ]);
  const [currentJob, setCurrentJob] = useState<ExtractionJob | null>(null);
  const [extractedRecords, setExtractedRecords] = useState<DatabaseRecord[]>([]);
  const [insertedRecords, setInsertedRecords] = useState<DatabaseRecord[]>([]);

  const addFiles = (files: UploadedFile[]) => {
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const addField = (field: SchemaField) => {
    setSchema(prev => [...prev, field]);
  };

  const removeField = (id: string) => {
    setSchema(prev => prev.filter(f => f.id !== id));
  };

  const updateField = (id: string, updates: Partial<SchemaField>) => {
    setSchema(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const updateRecord = (id: string, updates: Partial<DatabaseRecord>) => {
    setExtractedRecords(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const addInsertedRecords = (records: DatabaseRecord[]) => {
    const insertedWithTimestamp = records.map(r => ({
      ...r,
      insertedAt: new Date(),
    }));
    setInsertedRecords(prev => [...insertedWithTimestamp, ...prev]);
  };

  const resetExtraction = () => {
    setUploadedFiles([]);
    setCurrentJob(null);
    setExtractedRecords([]);
  };

  return (
    <ExtractionContext.Provider
      value={{
        uploadedFiles,
        setUploadedFiles,
        addFiles,
        removeFile,
        schema,
        setSchema,
        addField,
        removeField,
        updateField,
        currentJob,
        setCurrentJob,
        extractedRecords,
        setExtractedRecords,
        updateRecord,
        insertedRecords,
        addInsertedRecords,
        resetExtraction,
      }}
    >
      {children}
    </ExtractionContext.Provider>
  );
}

export function useExtraction() {
  const context = useContext(ExtractionContext);
  if (context === undefined) {
    throw new Error('useExtraction must be used within an ExtractionProvider');
  }
  return context;
}
