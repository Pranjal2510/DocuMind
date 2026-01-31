import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Plus, X, GripVertical, ChevronDown, Upload } from 'lucide-react';
import { SchemaField } from '@/types/extraction';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface SchemaBuilderProps {
  schema: SchemaField[];
  onAddField: (field: SchemaField) => void;
  onRemoveField: (id: string) => void;
  onUpdateField: (id: string, updates: Partial<SchemaField>) => void;
  onSetSchema?: (schema: SchemaField[]) => void;
}

const fieldTypes: { value: SchemaField['type']; label: string }[] = [
  { value: 'string', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'boolean', label: 'Yes/No' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'currency', label: 'Currency' },
];

// Map JSON schema types to our field types
const jsonTypeToFieldType = (jsonType: string, format?: string): SchemaField['type'] => {
  if (format === 'email') return 'email';
  if (format === 'uri' || format === 'url') return 'string';
  if (format === 'date' || format === 'date-time') return 'date';
  
  switch (jsonType) {
    case 'string': return 'string';
    case 'number': 
    case 'integer': return 'number';
    case 'boolean': return 'boolean';
    default: return 'string';
  }
};

// Recursively extract fields from JSON schema
const extractFieldsFromJsonSchema = (schema: Record<string, unknown>, prefix = ''): SchemaField[] => {
  const fields: SchemaField[] = [];
  const properties = schema.properties as Record<string, unknown> | undefined;
  const required = (schema.required as string[]) || [];
  
  if (!properties) return fields;
  
  for (const [key, value] of Object.entries(properties)) {
    const prop = value as Record<string, unknown>;
    const fieldName = prefix ? `${prefix}.${key}` : key;
    
    if (prop.type === 'object' && prop.properties) {
      // Recursively extract nested object fields
      fields.push(...extractFieldsFromJsonSchema(prop, fieldName));
    } else if (prop.type === 'array') {
      // For arrays, add as a string field (will contain JSON)
      fields.push({
        id: crypto.randomUUID(),
        name: fieldName,
        type: 'string',
        required: required.includes(key),
      });
    } else {
      fields.push({
        id: crypto.randomUUID(),
        name: fieldName,
        type: jsonTypeToFieldType(prop.type as string, prop.format as string),
        required: required.includes(key),
      });
    }
  }
  
  return fields;
};

export function SchemaBuilder({ schema, onAddField, onRemoveField, onUpdateField, onSetSchema }: SchemaBuilderProps) {
  const [showJsonUpload, setShowJsonUpload] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const { toast } = useToast();

  const handleAddField = () => {
    const newField: SchemaField = {
      id: crypto.randomUUID(),
      name: `Field ${schema.length + 1}`,
      type: 'string',
      required: false,
    };
    onAddField(newField);
  };

  const handleApplyJsonSchema = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      let newFields: SchemaField[] = [];
      
      // Check if it's a JSON Schema format (has $schema or properties)
      if (parsed.$schema || parsed.properties) {
        newFields = extractFieldsFromJsonSchema(parsed);
      } 
      // Check if it's our simple format: {fields: [...]}
      else if (parsed.fields && Array.isArray(parsed.fields)) {
        newFields = parsed.fields.map((f: Record<string, unknown>) => ({
          id: crypto.randomUUID(),
          name: f.name as string || 'Unnamed',
          type: (f.type as SchemaField['type']) || 'string',
          required: Boolean(f.required),
        }));
      }
      // Check if it's a plain object - extract keys as fields
      else if (typeof parsed === 'object' && !Array.isArray(parsed)) {
        newFields = Object.keys(parsed).map(key => ({
          id: crypto.randomUUID(),
          name: key,
          type: 'string' as const,
          required: false,
        }));
      }
      
      if (newFields.length === 0) {
        throw new Error('No fields could be extracted from the JSON');
      }
      
      // If onSetSchema is provided, replace all fields; otherwise add to existing
      if (onSetSchema) {
        onSetSchema(newFields);
      } else {
        // Add each field individually
        newFields.forEach(field => onAddField(field));
      }
      
      toast({
        title: 'Schema Applied',
        description: `Successfully imported ${newFields.length} field(s)`,
      });
      
      setShowJsonUpload(false);
      setJsonInput('');
    } catch (err) {
      toast({
        title: 'Invalid JSON',
        description: err instanceof Error ? err.message : 'Could not parse JSON schema',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-foreground">Schema Definition</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowJsonUpload(!showJsonUpload)}
          className="gap-2"
        >
          <Upload className="h-4 w-4" />
          Import JSON
        </Button>
      </div>

      {showJsonUpload && (
        <div className="p-4 bg-muted/50 rounded-xl border border-border animate-scale-in">
          <p className="text-sm text-muted-foreground mb-2">
            Paste your JSON schema (supports JSON Schema draft-07 format)
          </p>
          <textarea
            className="w-full h-48 p-3 text-sm font-mono bg-background border border-border rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder='{"fields": [{"name": "Name", "type": "string", "required": true}]}'
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
          />
          <div className="flex gap-2 mt-2">
            <Button size="sm" className="gradient-bg" onClick={handleApplyJsonSchema}>Apply Schema</Button>
            <Button size="sm" variant="ghost" onClick={() => { setShowJsonUpload(false); setJsonInput(''); }}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {schema.map((field, index) => (
          <div
            key={field.id}
            className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl group hover:bg-muted/50 transition-colors animate-fade-in"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <Input
              value={field.name}
              onChange={(e) => onUpdateField(field.id, { name: e.target.value })}
              className="flex-1 h-9 bg-background"
              placeholder="Field name"
            />

            <Select
              value={field.type}
              onValueChange={(value: SchemaField['type']) => onUpdateField(field.id, { type: value })}
            >
              <SelectTrigger className="w-32 h-9 bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {fieldTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center gap-2">
              <Switch
                id={`required-${field.id}`}
                checked={field.required}
                onCheckedChange={(checked) => onUpdateField(field.id, { required: checked })}
              />
              <Label htmlFor={`required-${field.id}`} className="text-xs text-muted-foreground">
                Required
              </Label>
            </div>

            <button
              onClick={() => onRemoveField(field.id)}
              className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-destructive/10 transition-all"
            >
              <X className="h-4 w-4 text-destructive" />
            </button>
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        onClick={handleAddField}
        className="w-full gap-2 border-dashed"
      >
        <Plus className="h-4 w-4" />
        Add Custom Field
      </Button>

      {schema.length > 0 && (
        <div className="p-4 bg-muted/30 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-foreground">Schema Preview</span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
          <pre className="text-xs font-mono text-muted-foreground overflow-x-auto">
            {JSON.stringify(
              schema.map(({ id, ...rest }) => rest),
              null,
              2
            )}
          </pre>
        </div>
      )}
    </div>
  );
}
