import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useExtraction } from '@/contexts/ExtractionContext';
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
  FileDown
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function RecordsPage() {
  const { insertedRecords, schema } = useExtraction();
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  // Filter records based on search
  const filteredRecords = insertedRecords.filter(record => {
    if (!searchQuery) return true;
    return Object.values(record.data).some(value => 
      String(value).toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Pagination
  const totalPages = Math.ceil(filteredRecords.length / recordsPerPage);
  const startIndex = (currentPage - 1) * recordsPerPage;
  const paginatedRecords = filteredRecords.slice(startIndex, startIndex + recordsPerPage);

  const handleExport = (format: 'csv' | 'sql' | 'report') => {
    console.log('Exporting as:', format);
    // In a real app, this would generate and download the file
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
          {insertedRecords.length === 0 ? (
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
                    Showing {startIndex + 1}-{Math.min(startIndex + recordsPerPage, filteredRecords.length)} of {filteredRecords.length} records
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
              {insertedRecords.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No extraction jobs yet
                </p>
              ) : (
                <div className="space-y-3">
                  {[...new Set(insertedRecords.map(r => r.sourceFile))].slice(0, 5).map((fileName, index) => (
                    <div
                      key={fileName}
                      className="flex items-center justify-between p-3 bg-muted/30 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-primary" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {insertedRecords.filter(r => r.sourceFile === fileName).length} records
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
