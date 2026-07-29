/**
 * Security Utility for File Uploads
 * Implements strict validation protocols for institutional document attachments.
 */

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'docx', 'png'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

/**
 * Validates a file for institutional security standards
 * @param {File} file - The file object to validate
 * @returns {Object} - { isValid: boolean, error: string | null }
 */
export const validateFileUpload = (file) => {
  if (!file) {
    return { isValid: false, error: 'No file selected.' };
  }

  // 1. File Size Validation
  if (file.size > MAX_FILE_SIZE) {
    return { isValid: false, error: 'File size exceeds 5MB operational limit.' };
  }

  const fileName = file.name;
  const parts = fileName.split('.');

  // 2. Extension Whitelist Check
  const extension = parts[parts.length - 1].toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return { isValid: false, error: `Unauthorized format. Allowed: ${ALLOWED_EXTENSIONS.join(', ').toUpperCase()}` };
  }

  // 4. Malicious Pattern Detection (Extra Security Layer)
  const suspiciousPatterns = ['php', 'exe', 'sh', 'bat', 'js', 'jar', 'jsp'];
  if (suspiciousPatterns.some(p => fileName.toLowerCase().includes(`.${p}`))) {
    return { isValid: false, error: 'Security Alert: Suspicious file pattern detected.' };
  }

  return { isValid: true, error: null };
};
