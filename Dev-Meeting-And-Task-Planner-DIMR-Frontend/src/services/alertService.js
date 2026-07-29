import Swal from 'sweetalert2';
import { getAlertBaseOptions } from '../shared/utils/alertOptions';

const AlertService = {
  success: (title, text) => {
    return Swal.fire(getAlertBaseOptions({
      icon: 'success',
      title: title || 'Success',
      text: text || '',
      confirmButtonText: 'OK'
    }));
  },

  error: (title, text) => {
    return Swal.fire(getAlertBaseOptions({
      icon: 'error',
      title: title || 'Error',
      text: text || 'Something went wrong!',
      confirmButtonText: 'OK'
    }));
  },

  warning: (title, text) => {
    return Swal.fire(getAlertBaseOptions({
      icon: 'warning',
      title: title || 'Warning',
      text: text || '',
      confirmButtonText: 'OK'
    }));
  },

  info: (title, text) => {
    return Swal.fire(getAlertBaseOptions({
      icon: 'info',
      title: title || 'Info',
      text: text || '',
      confirmButtonText: 'OK'
    }));
  },

  confirm: (title, text, confirmButtonText = 'Yes', cancelButtonText = 'No') => {
    return Swal.fire(getAlertBaseOptions({
      title: title || 'Are you sure?',
      text: text || "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: confirmButtonText,
      cancelButtonText: cancelButtonText
    }));
  },

  deleteConfirm: (title, text) => {
    return Swal.fire(getAlertBaseOptions({
      title: title || 'Are you sure?',
      text: text || "This action cannot be undone!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel'
    }));
  }
};

export default AlertService;
