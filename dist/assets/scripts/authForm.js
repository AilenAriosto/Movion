// authForm.js — validación accesible, mensajes y ayudas para cualquier form[data-authForm]
(() => {
  const FIELDS = '.auth-field__input, .auth-field__checkbox';

  // Textos para ?error=... y ?status=... (útil en un sitio estático, o tras redirigir desde el backend).
  // Con backend podés renderizar el mensaje en el HTML o llamar a AuthForm.setError / setNotice.
  const MESSAGES = {
    error: {
      // Genérico a propósito: no revela si falló el usuario o la contraseña
      invalid: 'Incorrect username or password. Please try again.',
      unavailable: "We couldn't log you in right now. Please try again in a few minutes."
    },
    status: {
      'password-updated': 'Your password was updated. Log in with your new password.',
      'signed-out': 'You have been signed out.',
      'email-verified': 'Your email is verified. You can log in now.'
    }
  };

  // Requisitos de contraseña. Se declaran en el Pug (rules: [{ rule: 'min', text }]).
  const RULES = {
    min: (input) => input.value.length >= (input.minLength > 0 ? input.minLength : 8),
    letter: (input) => /\p{L}/u.test(input.value),
    number: (input) => /\d/.test(input.value)
  };

  // ---------- Requisitos y coincidencia ----------
  function syncRules(input) {
    const field = input.closest('.auth-field');
    const items = field.querySelectorAll('.auth-field__rule');
    let allMet = true;

    items.forEach((li) => {
      const test = RULES[li.dataset.rule];
      const met = test ? test(input) : true;
      li.dataset.met = String(met);
      if (!met) allMet = false;

      // Estado para lectores de pantalla (el tilde visual es aria-hidden)
      let state = li.querySelector('.authForm__sr');
      if (!state) {
        state = document.createElement('span');
        state.className = 'authForm__sr';
        li.append(state);
      }
      state.textContent = met ? ' (met)' : ' (not met)';
    });

    input.setCustomValidity('');
    if (input.value && items.length && !allMet) {
      input.setCustomValidity(input.dataset.errorRules || 'Your password does not meet the requirements.');
    }

    // Confirmar contraseña: debe coincidir con el otro campo
    const target = input.dataset.matches && document.getElementById(input.dataset.matches);
    if (input.value && target && target.value !== input.value) {
      input.setCustomValidity(input.dataset.errorMatch || 'The passwords do not match.');
    }
  }

  // ---------- Validación ----------
  function messageFor(input) {
    const { validity } = input;
    if (validity.valueMissing) return input.dataset.errorRequired || 'This field is required.';
    if (validity.typeMismatch) return input.dataset.errorType || input.validationMessage;
    if (validity.customError) return input.validationMessage;
    if (validity.tooShort) return input.dataset.errorShort || input.validationMessage;
    return input.validationMessage;
  }

  function validate(input) {
    syncRules(input);
    const error = input.closest('.auth-field').querySelector('.auth-field__error');
    const valid = input.checkValidity();
    input.setAttribute('aria-invalid', String(!valid));
    error.textContent = valid ? '' : messageFor(input);
    return valid;
  }

  // ---------- Mensajes ----------
  function hidePassword(input) {
    input.type = 'password';
    const toggle = input.closest('.auth-field__control')?.querySelector('.auth-field__toggle');
    if (toggle) toggle.setAttribute('aria-pressed', 'false');
  }

  // Error general. No marca ningún campo como inválido: el mensaje es genérico a propósito.
  // Con reset (por defecto) borra las contraseñas y enfoca la primera, para volver a escribirla.
  function setError(form, message, { reset = true } = {}) {
    const el = form.querySelector('.authForm__error');
    if (!el) return;
    el.textContent = message;
    if (!reset) return;
    const passwords = form.querySelectorAll('.auth-field__input--password');
    passwords.forEach((input) => { input.value = ''; hidePassword(input); syncRules(input); });
    if (passwords[0]) passwords[0].focus();
  }

  function setNotice(form, message) {
    const el = form.querySelector('.authForm__notice');
    if (el) el.textContent = message;
  }

  // ?error=invalid / ?status=password-updated → muestra el mensaje y limpia la URL (no reaparece al recargar)
  function applyUrlFeedback(form) {
    const params = new URLSearchParams(window.location.search);
    const error = MESSAGES.error[params.get('error')];
    const notice = MESSAGES.status[params.get('status')];
    if (!error && !notice) return;

    if (notice) setNotice(form, notice);
    if (error) setError(form, error, { reset: false });

    params.delete('error');
    params.delete('status');
    const query = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (query ? `?${query}` : '') + window.location.hash);
  }

  // ---------- Inicialización ----------
  function initForm(form) {
    const fields = Array.from(form.querySelectorAll(FIELDS));
    const formError = form.querySelector('.authForm__error');

    // Mostrar / ocultar contraseña (el botón viene oculto: sin JS no se ofrece algo que no funciona)
    form.querySelectorAll('.auth-field__toggle').forEach((toggle) => {
      const input = document.getElementById(
        toggle.getAttribute('aria-controls')
      );

      if (!input) return;

      toggle.hidden = false;

      toggle.addEventListener('click', () => {
        const show = input.type === 'password';

        input.type = show ? 'text' : 'password';

        toggle.setAttribute('aria-pressed', String(show));
        toggle.setAttribute(
          'aria-label',
          show ? 'Hide password' : 'Show password'
        );
      });
    });

    fields.forEach((input) => {
      const isCheckbox = input.type === 'checkbox';
      syncRules(input); // estado inicial de los requisitos

      // No marca error solo por pasar con Tab: valida al salir si hay texto o ya había error
      input.addEventListener('blur', () => {
        if (isCheckbox) return;
        if (input.value || input.getAttribute('aria-invalid') === 'true') validate(input);
      });

      input.addEventListener('input', () => {
        syncRules(input); // los requisitos se actualizan mientras escribe
        // Una vez marcado, el error desaparece apenas el valor es válido
        if (input.getAttribute('aria-invalid') === 'true') validate(input);
        // El error general deja de tener sentido al editar
        if (formError) formError.textContent = '';
      });

      // Confirmar contraseña: se revalida cuando cambia la contraseña original
      const target = input.dataset.matches && document.getElementById(input.dataset.matches);
      if (target) {
        target.addEventListener('input', () => {
          if (input.value || input.getAttribute('aria-invalid') === 'true') validate(input);
        });
      }
    });

    form.addEventListener('submit', (e) => {
      const invalid = fields.filter((input) => !validate(input));
      if (invalid.length) {
        e.preventDefault();
        invalid[0].focus(); // el lector de pantalla lee label + error (aria-describedby)
        return;
      }
      // Solo para maquetas sin backend: navega sin enviar datos (nunca pongas contraseñas en la URL)
      if (form.dataset.demoRedirect) {
        e.preventDefault();
        window.location.assign(form.dataset.demoRedirect);
      }
    });

    applyUrlFeedback(form);
  }

  document.querySelectorAll('form[data-authForm]').forEach(initForm);

  // API para usar desde tu código (ej. después de un fetch al login)
  window.AuthForm = { setError, setNotice };
})();
