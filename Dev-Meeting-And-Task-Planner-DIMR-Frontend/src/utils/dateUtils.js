/**
 * Formats a date string or object to DD-MM-YYYY format
 * @param {string|Date} dateSource - The date to format (YYYY-MM-DD, ISO string, or Date object)
 * @returns {string} - Formatted date string (DD-MM-YYYY)
 */
export const formatDate = (dateSource) => {
  if (!dateSource) return '';

  try {
    let date;
    
    if (dateSource instanceof Date) {
      date = dateSource;
    } else if (typeof dateSource === 'string') {
      // Handle YYYY-MM-DD specifically
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateSource)) {
        const [y, m, d] = dateSource.split('-');
        return `${d}-${m}-${y}`;
      }
      
      // Handle other string formats
      date = new Date(dateSource);
    } else if (typeof dateSource === 'number') {
      date = new Date(dateSource);
    }

    if (date && !isNaN(date.getTime())) {
      const d = String(date.getDate()).padStart(2, '0');
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const y = date.getFullYear();
      return `${d}-${m}-${y}`;
    }
  } catch (e) {
    console.error('Error formatting date:', e);
  }

  return dateSource;
};
