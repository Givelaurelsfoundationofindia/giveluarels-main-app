// Console output is visible to every visitor via DevTools - in production this
// used to dump full PII (Aadhaar numbers, DOB, addresses, payment payloads,
// API URLs, tokens) straight into the browser console. These wrappers are
// silent by default in EVERY environment, including local `npm start` - not
// just production builds - so nothing ever prints unless someone explicitly
// opts in for a debugging session.
//
// To temporarily re-enable while debugging locally, run in the browser
// console: localStorage.setItem('glf_debug', 'true') and reload. Turn it
// back off with localStorage.removeItem('glf_debug').
const isDebugEnabled = () => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem('glf_debug') === 'true';
  } catch {
    return false;
  }
};

export const devLog = (...args) => {
  if (isDebugEnabled()) console.log(...args);
};

export const devWarn = (...args) => {
  if (isDebugEnabled()) console.warn(...args);
};

export const devError = (...args) => {
  if (isDebugEnabled()) console.error(...args);
};
