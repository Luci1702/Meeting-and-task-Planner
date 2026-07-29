import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import AppButton from '../Button/AppButton';

const AppPagination = ({ 
  currentPage, 
  totalPages, 
  totalElements, 
  onPageChange,
  pageSize,
  itemLabel = 'items'
}) => {
  const startRecord = totalElements === 0 ? 0 : currentPage * pageSize + 1;
  const endRecord = totalElements === 0 ? 0 : Math.min((currentPage + 1) * pageSize, totalElements);

  return (
    <div className="app-pagination">
      <p className="app-pagination__summary">
        Showing {startRecord} to {endRecord} of {totalElements} {itemLabel}
      </p>
      <div className="app-pagination__controls">
        <AppButton
          variant="secondary"
          onClick={() => onPageChange(Math.max(currentPage - 1, 0))}
          disabled={currentPage === 0}
        >
          <ChevronLeft size={14} />
          <span>Previous</span>
        </AppButton>
        <span className="app-pagination__status">
          Page {totalPages === 0 ? 0 : currentPage + 1} of {Math.max(totalPages, 1)}
        </span>
        <AppButton
          variant="secondary"
          onClick={() => onPageChange(Math.min(currentPage + 1, Math.max(totalPages - 1, 0)))}
          disabled={totalPages === 0 || currentPage >= totalPages - 1}
        >
          <span>Next</span>
          <ChevronRight size={14} />
        </AppButton>
      </div>
    </div>
  );
};

export default AppPagination;
