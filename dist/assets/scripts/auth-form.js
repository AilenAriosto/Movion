// auth-form.js — validación accesible para cualquier form[data-auth-form]
(() => {
  function messageFor(input) {
    const { validity } = input;
    if (validity.valueMissing) return input.dataset.errorRequired || 'This field is required.';
    if (validity.typeMismatch) return input.dataset.errorType || input.validationMessage;
    if (validity.tooShort) return input.dataset.errorShort || input.validationMessage;
    return input.validationMessage;
  }

  function validate(input) {
    const error = input.closest('.auth-field').querySelector('.auth-field__error');
    const valid = input.checkValidity();
    input.setAttribute('aria-invalid', String(!valid));
    error.textContent = valid ? '' : messageFor(input);
    return valid;
  }

  function initForm(form) {
    const fields = Array.from(form.querySelectorAll('.auth-field__input'));
    const formError = form.querySelector('.auth-form__error');

    form.addEventListener('submit', (e) => {
      const invalid = fields.filter((input) => !validate(input));
      if (invalid.length) {
        e.preventDefault();
        invalid[0].focus(); // el lector de pantalla lee label + error (aria-describedby)
      }
    });

    fields.forEach((input) => {
      // No marca error solo por pasar con Tab: valida al salir si hay texto o ya había error
      input.addEventListener('blur', () => {
        if (input.value || input.getAttribute('aria-invalid') === 'true') validate(input);
      });

      input.addEventListener('input', () => {
        // Una vez marcado, el error desaparece apenas el valor es válido
        if (input.getAttribute('aria-invalid') === 'true') validate(input);
        // El error general (ej. "credenciales incorrectas") deja de tener sentido al editar
        if (formError) formError.textContent = '';
      });
    });
  }

  document.querySelectorAll('form[data-auth-form]').forEach(initForm);
})();
