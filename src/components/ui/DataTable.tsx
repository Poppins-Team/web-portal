import React, { useState, useMemo } from 'react';
import { cn } from '@/utils/cn';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { EmptyState } from './EmptyState';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T;
  cell?: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  searchPlaceholder?: string;
  searchFilter?: (item: T, query: string) => boolean;
  filterSlot?: React.ReactNode;
  onRowClick?: (item: T) => void;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function DataTable<T extends { id?: string | number }>({
  data,
  columns,
  searchPlaceholder = 'Buscar...',
  searchFilter,
  filterSlot,
  onRowClick,
  pageSize = 6,
  emptyTitle = 'No hay registros',
  emptyDescription = 'No se encontraron datos que coincidan con la búsqueda.',
  className,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredData = useMemo(() => {
    if (!search.trim() || !searchFilter) return data;
    return data.filter((item) => searchFilter(item, search.trim().toLowerCase()));
  }, [data, search, searchFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedData = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, validCurrentPage, pageSize]);

  return (
    <div className={cn('bg-white rounded-2xl border border-[#EBDCDC] shadow-sm overflow-hidden', className)}>
      {/* Controls Bar: Search & Extra Filters */}
      {(searchFilter || filterSlot) && (
        <div className="p-4 border-b border-[#EBDCDC] bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {searchFilter ? (
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-[#EBDCDC] focus:border-[#720026] focus:ring-1 focus:ring-[#720026] focus:outline-none"
              />
            </div>
          ) : <div />}
          {filterSlot && <div className="flex items-center gap-2 flex-wrap">{filterSlot}</div>}
        </div>
      )}

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#4F000B] text-white select-none">
            <tr>
              {columns.map((col, index) => (
                <th
                  key={index}
                  scope="col"
                  className={cn(
                    'px-4 py-3.5 font-semibold text-xs tracking-wider uppercase first:pl-6 last:pr-6',
                    col.className
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EBDCDC]/50">
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-8">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIndex) => (
                <tr
                  key={row.id ?? rowIndex}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={cn(
                    'transition-colors hover:bg-[#FDF8F7]',
                    onRowClick && 'cursor-pointer hover:bg-[#F7EBEB]/50'
                  )}
                >
                  {columns.map((col, colIndex) => {
                    const value = col.accessorKey ? (row[col.accessorKey] as React.ReactNode) : null;
                    return (
                      <td
                        key={colIndex}
                        className={cn(
                          'px-4 py-3.5 text-gray-700 whitespace-nowrap first:pl-6 last:pr-6 font-normal',
                          col.className
                        )}
                      >
                        {col.cell ? col.cell(row) : value}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {filteredData.length > 0 && (
        <div className="px-6 py-3 border-t border-[#EBDCDC] bg-[#FDFBFA] flex items-center justify-between text-xs text-gray-500">
          <span>
            Mostrando{' '}
            <strong className="text-gray-900">
              {filteredData.length === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1}
            </strong>{' '}
            a{' '}
            <strong className="text-gray-900">
              {Math.min(validCurrentPage * pageSize, filteredData.length)}
            </strong>{' '}
            de <strong className="text-gray-900">{filteredData.length}</strong> resultados
          </span>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={validCurrentPage === 1}
              aria-label="Página anterior"
              className="p-1.5 rounded-lg border border-[#EBDCDC] bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-medium text-gray-800">
              {validCurrentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={validCurrentPage === totalPages}
              aria-label="Página siguiente"
              className="p-1.5 rounded-lg border border-[#EBDCDC] bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
