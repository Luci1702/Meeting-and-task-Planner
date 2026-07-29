import Swal from 'sweetalert2';
import { getAlertBaseOptions } from '../shared/utils/alertOptions';

const baseOptions = getAlertBaseOptions();

export const confirmAction = async ({
  title,
  text,
  icon = 'warning',
  confirmButtonText = 'Confirm',
  cancelButtonText = 'Cancel'
}) => {
  const result = await Swal.fire({
    ...baseOptions,
    title,
    text,
    icon,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText
  });

  return result.isConfirmed;
};

export const showSuccessAlert = async (title, text) => {
  await Swal.fire({
    ...baseOptions,
    title,
    text,
    icon: 'success',
    confirmButtonText: 'OK'
  });
};

export const showErrorAlert = async (title, text) => {
  await Swal.fire({
    ...baseOptions,
    title,
    text,
    icon: 'error',
    confirmButtonText: 'OK'
  });
};

export const promptForText = async ({
  title,
  text,
  inputLabel,
  inputPlaceholder,
  required = false,
  confirmButtonText = 'Submit'
}) => {
  const result = await Swal.fire({
    ...baseOptions,
    title,
    text,
    input: 'textarea',
    inputLabel,
    inputPlaceholder,
    inputAttributes: {
      'aria-label': inputLabel || title
    },
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText: 'Cancel',
    preConfirm: (value) => {
      if (required && !value?.trim()) {
        Swal.showValidationMessage('This field is required.');
      }
      return value?.trim() || '';
    }
  });

  if (!result.isConfirmed) {
    return null;
  }

  return result.value || '';
};
