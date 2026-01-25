import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useExtraction } from '@/contexts/ExtractionContext';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Download, 
  FileText, 
  Search, 
  Plus, 
  ChevronLeft, 
  ChevronRight,
  RefreshCw,
  FileCode,
  FileSpreadsheet,
  FileDown,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { documentApi, DocumentRecord } from '@/lib/api/documents';
import { useToast } from '@/hooks/use-toast';

export default function RecordsPage() {
  const { insertedRecords, schema } = useExtraction();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [dbRecords, setDbRecords] = useState<DocumentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);
  const recordsPerPage = 10;

  // Fetch records from database on mount
  useEffect(() => {
    if (user) {
      fetchRecords();
    }
  }, [user, currentPage]);

  const fetchRecords = async () => {
    if (!user) return;
    
    setIsLoading(true);
    try {
      const response = await documentApi.getHistory(user.id, currentPage, recordsPerPage);
      setDbRecords(response.documents);
      setTotalRecords(response.total);
    } catch (error) {
      console.error('Failed to fetch records:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch records from database',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Combine local and DB records (local takes priority for recent insertions)
  const allRecords = React.useMemo(() => {
    const localIds = new Set(insertedRecords.map(r => r.id));
    const filteredDbRecords = dbRecords.filter(r => !localIds.has(r.document_id));
    
    // Convert DB records to display format
    const formattedDbRecords = filteredDbRecords.map(r => ({
      id: r.document_id,
      data: r.extracted_data as Record<string, string | number | boolean | null>,
      sourceFile: r.file_name,
      confidence: Math.round(r.extraction_confidence * 100),
      validated: true,
      insertedAt: new Date(r.created_at),
    }));
    
    return [...insertedRecords, ...formattedDbRecords];
  }, [insertedRecords, dbRecords]);

  // Filter records based on search
  const filteredRecords = allRecords.filter(record => {
    if (!searchQuery) return true;
    return Object.values(record.data).some(value => 
      String(value).toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Pagination
  const totalPages = Math.max(1, Math.ceil(totalRecords / recordsPerPage));
  const paginatedRecords = filteredRecords;

  const handleExport = (format: 'csv' | 'sql' | 'report') => {
    const dataToExport = filteredRecords;
    
    if (format === 'csv') {
      // Generate CSV
      const headers = schema.length > 0 
        ? schema.map(s => s.name) 
        : Object.keys(dataToExport[0]?.data || {});
      
      const csvContent = [
        headers.join(','),
        ...dataToExport.map(record => 
          headers.map(h => JSON.stringify(record.data[h] ?? '')).join(',')
        )
      ].join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `docuMind_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast({
        title: 'Export Complete',
        description: `Exported ${dataToExport.length} records as CSV`,
      });
    } else if (format === 'report') {
      // Generate JSON report
      const reportData = {
        exportDate: new Date().toISOString(),
        totalRecords: dataToExport.length,
        records: dataToExport,
      };
      
      const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `docuMind_report_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast({
        title: 'Report Generated',
        description: `Downloaded report with ${dataToExport.length} records`,
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Records & History
              </h1>
              <p className="text-muted-foreground">
                View your extracted records and export data
              </p>
            </div>
            <Link to="/upload">
              <Button className="gradient-bg gap-2">
                <Plus className="h-4 w-4" />
                New Extraction
              </Button>
            </Link>
          </div>

          {/* Search & Export Controls */}
          <div className="card-elevated p-4 mb-6 animate-fade-in">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search records..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      <Download className="h-4 w-4" />
                      Export
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleExport('csv')}>
                      <FileSpreadsheet className="h-4 w-4 mr-2" />
                      Export CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExport('sql')}>
                      <FileCode className="h-4 w-4 mr-2" />
                      Export SQL
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExport('report')}>
                      <FileDown className="h-4 w-4 mr-2" />
                      Download Report
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* Records Table */}
          {isLoading ? (
            <div className="card-elevated p-12 text-center animate-fade-in">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading records...</p>
            </div>
          ) : allRecords.length === 0 ? (
            <div className="card-elevated p-12 text-center animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No Records Yet</h3>
              <p className="text-muted-foreground mb-6">
                Start by uploading documents and extracting data
              </p>
              <Link to="/upload">
                <Button className="gradient-bg gap-2">
                  <Plus className="h-4 w-4" />
                  Start Extraction
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="card-elevated overflow-hidden animate-fade-in">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Status</th>
                        {schema.length > 0 ? (
                          schema.slice(0, 4).map(field => (
                            <th key={field.id} className="p-4 text-left text-sm font-semibold text-foreground">
                              {field.name}
                            </th>
                          ))
                        ) : (
                          <>
                            <th className="p-4 text-left text-sm font-semibold text-foreground">Name</th>
                            <th className="p-4 text-left text-sm font-semibold text-foreground">Date</th>
                            <th className="p-4 text-left text-sm font-semibold text-foreground">Amount</th>
                          </>
                        )}
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Source</th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Inserted</th>
                        <th className="p-4 text-left text-sm font-semibold text-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedRecords.map((record, index) => (
                        <tr
                          key={record.id}
                          className={cn(
                            'border-b border-border hover:bg-muted/30 transition-colors',
                            index % 2 === 0 ? 'bg-background' : 'bg-muted/10'
                          )}
                        >
                          <td className="p-4">
                            <StatusBadge status="completed" />
                          </td>
                          {schema.length > 0 ? (
                            schema.slice(0, 4).map(field => (
                              <td key={field.id} className="p-4 text-sm text-foreground">
                                {String(record.data[field.name] ?? '-')}
                              </td>
                            ))
                          ) : (
                            <>
                              <td className="p-4 text-sm text-foreground">{String(record.data['Name'] ?? '-')}</td>
                              <td className="p-4 text-sm text-foreground">{String(record.data['Date'] ?? '-')}</td>
                              <td className="p-4 text-sm text-foreground">{String(record.data['Amount'] ?? '-')}</td>
                            </>
                          )}
                          <td className="p-4 text-sm text-muted-foreground">
                            {record.sourceFile}
                          </td>
                          <td className="p-4 text-sm text-muted-foreground">
                            {record.insertedAt?.toLocaleDateString() || '-'}
                          </td>
                          <td className="p-4">
                            <Button variant="ghost" size="icon">
                              <RefreshCw className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    Page {currentPage} of {totalPages} ({totalRecords} total records)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-foreground px-3">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Batch Job History */}
          <div className="mt-12">
            <h2 className="text-xl font-semibold text-foreground mb-4">Extraction History</h2>
            <div className="card-elevated p-6">
              {allRecords.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No extraction jobs yet
                </p>
              ) : (
                <div className="space-y-3">
                  {[...new Set(allRecords.map(r => r.sourceFile))].slice(0, 5).map((fileName) => (
                    <div
                      key={fileName}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-primary" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {allRecords.filter(r => r.sourceFile === fileName).length} records
                          </p>
                        </div>
                      </div>
                      <StatusBadge status="completed" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
