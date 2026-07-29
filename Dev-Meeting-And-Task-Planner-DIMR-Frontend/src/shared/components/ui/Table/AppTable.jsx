import React from 'react';

const AppTable = ({ 
  columns, 
  data, 
  loading, 
  onRowClick,
  emptyMessage = 'No records found',
  skeletonRows = 5,
  expandedRowRender,
  expandedRowId
}) => {
  if (loading) {
    return (
      <div className="app-table-scroll animate-pulse">
        <table className="app-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} className={col.className}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: skeletonRows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((col, colIndex) => (
                  <td key={colIndex}>
                    <div className="app-skeleton-line w-full" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="app-table-scroll">
      <table className="app-table">
        <thead>
          <tr>
            {columns.map((col, idx) => (
              <th key={idx} className={col.className}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length > 0 ? (
            data.map((row, rowIndex) => {
              const isExpanded = expandedRowId === row.id;
              return (
                <React.Fragment key={row.id || rowIndex}>
                  <tr 
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`${onRowClick ? 'cursor-pointer' : ''} ${isExpanded ? 'app-table__row--expanded' : ''}`}
                  >
                    {columns.map((col, colIndex) => (
                      <td key={colIndex} className={col.className}>
                        {col.render ? col.render(row) : row[col.accessor]}
                      </td>
                    ))}
                  </tr>
                  {isExpanded && expandedRowRender && (
                    <tr className="app-table__expanded-row">
                      <td colSpan={columns.length} className="app-table__expanded-cell">
                        {expandedRowRender(row)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })
          ) : (
            <tr>
              <td colSpan={columns.length} className="text-center py-5">
                <p className="text-slate-400">{emptyMessage}</p>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default AppTable;
