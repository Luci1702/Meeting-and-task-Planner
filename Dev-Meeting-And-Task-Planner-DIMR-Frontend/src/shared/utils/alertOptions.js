export const alertClassNames = {
  popup: 'app-swal-popup',
  title: 'app-swal-title',
  htmlContainer: 'app-swal-html',
  input: 'app-swal-input',
  actions: 'app-swal-actions',
  confirmButton: 'swal-confirm-btn',
  cancelButton: 'swal-cancel-btn',
  denyButton: 'swal-deny-btn'
};

export const getAlertBaseOptions = (overrides = {}) => {
  const { customClass = {}, ...restOverrides } = overrides;

  return {
    buttonsStyling: false,
    reverseButtons: true,
    ...restOverrides,
    customClass: {
      ...alertClassNames,
      ...customClass
    }
  };
};
