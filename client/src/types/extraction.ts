export interface SchemaField {
  id: string;
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'email' | 'phone' | 'currency';
  required: boolean;
}

export interface UploadedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  file: File;
}

export interface ExtractedField {
  fieldId: string;
  fieldName: string;
  value: string | number | boolean | null;
  confidence: number; // 0-100
  originalText?: string;
}

export interface ExtractionResult {
  id: string;
  fileName: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  fields: ExtractedField[];
  rawText?: string;
  createdAt: Date;
}

export interface ExtractionJob {
  id: string;
  files: UploadedFile[];
  schema: SchemaField[];
  results: ExtractionResult[];
  status: 'uploading' | 'ingesting' | 'extracting' | 'validating' | 'ready' | 'inserted' | 'failed';
  createdAt: Date;
}

export interface DatabaseRecord {
  id: string;
  data: Record<string, string | number | boolean | null>;
  sourceFile: string;
  confidence: number;
  validated: boolean;
  insertedAt?: Date;
}
