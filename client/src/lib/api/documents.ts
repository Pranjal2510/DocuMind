/**
 * Document API Client
 * 
 * Handles all document-related API calls:
 * - OCR text extraction
 * - AI-powered data extraction
 * - Database operations (insert, history, etc.)
 */

import { getAuthToken } from './auth';

// API Base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// ============================================
// Types
// ============================================

export interface OCRExtractResponse {
  document_id: string;
  raw_text: string;
  preview_text: string;
  file_name: string;
  file_type: string;
  char_count: number;
  extracted_at: string;
}

export interface SchemaField {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'email' | 'phone' | 'currency';
  description?: string;
  required?: boolean;
}

export interface ExtractionSchema {
  fields: SchemaField[];
}

export interface AIExtractResponse {
  document_id: string;
  extracted_json: Record<string, unknown>;
  confidence: Record<string, number>;
  overall_confidence: number;
  extracted_at: string;
}

export interface ReaskFieldResponse {
  field_name: string;
  value: unknown;
  confidence: number;
}

export interface InsertDocumentRequest {
  document_id: string;
  extracted_json: Record<string, unknown>;
  user_id: string;
  file_name?: string;
  raw_text_preview?: string;
  extraction_confidence?: number;
  schema_used?: ExtractionSchema;
}

export interface InsertDocumentResponse {
  status: string;
  record_id: string;
  document_id: string;
  inserted_at: string;
}

export interface DocumentRecord {
  _id: string;
  document_id: string;
  user_id: string;
  extracted_data: Record<string, unknown>;
  file_name: string;
  created_at: string;
  extraction_confidence: number;
  raw_text_preview?: string;
  schema_used?: ExtractionSchema;
}

export interface HistoryResponse {
  documents: DocumentRecord[];
  total: number;
  page: number;
  page_size: number;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Make an authenticated API request
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  
  const headers: HeadersInit = {
    ...(options.headers || {}),
  };
  
  // Add auth header if token available
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }
  
  // Add content-type for JSON bodies (but not for FormData)
  if (options.body && !(options.body instanceof FormData)) {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(errorData.detail || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// ============================================
// OCR API
// ============================================

/**
 * Extract text from a document using OCR
 * 
 * @param file - The document file (PDF, PNG, JPG, etc.)
 * @returns OCR extraction result with document_id and raw_text
 */
export async function extractTextFromDocument(file: File): Promise<OCRExtractResponse> {
  const formData = new FormData();
  formData.append('file', file);
  
  const token = await getAuthToken();
  
  const response = await fetch(`${API_BASE_URL}/ocr/extract`, {
    method: 'POST',
    headers: token ? { 'Authorization': `Bearer ${token}` } : {},
    body: formData,
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: 'OCR extraction failed' }));
    throw new Error(errorData.detail || `HTTP ${response.status}`);
  }
  
  return response.json();
}

/**
 * Check OCR service health
 */
export async function checkOCRHealth(): Promise<{ status: string; tesseract_available: boolean; pdf2image_available: boolean }> {
  return apiRequest('/ocr/health');
}

// ============================================
// AI Extraction API
// ============================================

/**
 * Extract structured data from text using AI
 * 
 * @param documentId - Document ID from OCR step
 * @param rawText - The raw text extracted via OCR
 * @param schema - Schema defining fields to extract
 * @returns Extracted JSON with confidence scores
 */
export async function extractWithAI(
  documentId: string,
  rawText: string,
  schema: ExtractionSchema
): Promise<AIExtractResponse> {
  return apiRequest('/ai/extract', {
    method: 'POST',
    body: JSON.stringify({
      document_id: documentId,
      raw_text: rawText,
      schema: schema,
    }),
  });
}

/**
 * Re-extract a single field with more focused attention
 * 
 * @param documentId - Document ID
 * @param rawText - The raw text
 * @param fieldName - Name of field to re-extract
 * @param fieldType - Expected type of the field
 * @param fieldDescription - Description of what to extract
 * @param previousValue - The previous extraction value
 */
export async function reaskField(
  documentId: string,
  rawText: string,
  fieldName: string,
  fieldType: string = 'string',
  fieldDescription: string = '',
  previousValue?: unknown
): Promise<ReaskFieldResponse> {
  return apiRequest('/ai/reask', {
    method: 'POST',
    body: JSON.stringify({
      document_id: documentId,
      raw_text: rawText,
      field_name: fieldName,
      field_type: fieldType,
      field_description: fieldDescription,
      previous_value: previousValue,
    }),
  });
}

/**
 * Check AI service health
 */
export async function checkAIHealth(): Promise<{ status: string; provider: string; model: string }> {
  return apiRequest('/ai/health');
}

// ============================================
// Database API
// ============================================

/**
 * Insert extracted document data into MongoDB
 * 
 * @param request - Insert request with document data
 * @returns Insert response with record_id
 */
export async function insertDocument(request: InsertDocumentRequest): Promise<InsertDocumentResponse> {
  return apiRequest('/db/insert', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/**
 * Get document history for a user
 * 
 * @param userId - User ID to fetch history for
 * @param page - Page number (default 1)
 * @param pageSize - Items per page (default 20)
 */
export async function getDocumentHistory(
  userId: string,
  page: number = 1,
  pageSize: number = 20
): Promise<HistoryResponse> {
  return apiRequest(`/db/history?user_id=${encodeURIComponent(userId)}&page=${page}&page_size=${pageSize}`);
}

/**
 * Get a specific document by ID
 */
export async function getDocument(documentId: string): Promise<DocumentRecord> {
  return apiRequest(`/db/document/${encodeURIComponent(documentId)}`);
}

/**
 * Update a document's extracted data
 */
export async function updateDocument(
  documentId: string,
  extractedJson: Record<string, unknown>
): Promise<{ status: string; document_id: string }> {
  return apiRequest(`/db/document/${encodeURIComponent(documentId)}`, {
    method: 'PUT',
    body: JSON.stringify({ extracted_json: extractedJson }),
  });
}

/**
 * Delete a document
 */
export async function deleteDocument(documentId: string): Promise<{ status: string; document_id: string }> {
  return apiRequest(`/db/document/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  });
}

/**
 * Check database connection health
 */
export async function checkDBHealth(): Promise<{ status: string; database?: string; message?: string }> {
  return apiRequest('/db/health');
}

// ============================================
// Convenience Functions
// ============================================

/**
 * Full extraction pipeline: OCR + AI extraction
 * 
 * Convenience function that combines OCR and AI extraction in one call.
 * 
 * @param file - The document file
 * @param schema - Schema defining fields to extract
 * @returns Combined result with document_id, raw_text, and extracted_json
 */
export async function extractDocument(
  file: File,
  schema: ExtractionSchema
): Promise<{
  document_id: string;
  file_name: string;
  raw_text: string;
  preview_text: string;
  extracted_json: Record<string, unknown>;
  confidence: Record<string, number>;
  overall_confidence: number;
}> {
  // Step 1: OCR extraction
  const ocrResult = await extractTextFromDocument(file);
  
  // Step 2: AI extraction
  const aiResult = await extractWithAI(
    ocrResult.document_id,
    ocrResult.raw_text,
    schema
  );
  
  return {
    document_id: ocrResult.document_id,
    file_name: ocrResult.file_name,
    raw_text: ocrResult.raw_text,
    preview_text: ocrResult.preview_text,
    extracted_json: aiResult.extracted_json,
    confidence: aiResult.confidence,
    overall_confidence: aiResult.overall_confidence,
  };
}

/**
 * Export document API for easy importing
 */
export const documentApi = {
  // OCR
  extractText: extractTextFromDocument,
  checkOCRHealth,
  
  // AI
  extractWithAI,
  reaskField,
  checkAIHealth,
  
  // Database
  insert: insertDocument,
  getHistory: getDocumentHistory,
  get: getDocument,
  update: updateDocument,
  delete: deleteDocument,
  checkDBHealth,
  
  // Convenience
  extractDocument,
};

export default documentApi;
