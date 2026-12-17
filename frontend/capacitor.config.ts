import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.givelaurelsfoundation.gtst',
  appName: 'Give Laurels Foundation',
  webDir: 'build',
  server: {
    // hostname/androidScheme: without this, Capacitor's local dev server
    // pretends to be https://localhost, which is the Origin header every
    // axios call from the app carries. The backend's CORS allowlist
    // (backend/src/app.js) only trusts env.frontendUrl,
    // givelaurelsfoundation.com and www.givelaurelsfoundation.com -
    // https://localhost was never in it, so the browser (Capacitor's
    // WebView is a real Chromium engine, CORS applies exactly like a
    // normal browser tab) silently blocked every response, surfacing to
    // axios as "no response received" (err.request set, err.response
    // undefined) - exactly the "Network error. Please check your
    // connection." users saw on login. Setting hostname to
    // www.givelaurelsfoundation.com makes the app's own Origin match an
    // already-allowlisted value, with zero backend change. (This is
    // Capacitor's own documented pattern for exactly this situation -
    // asset loading is unaffected, Capacitor's local server still
    // intercepts and serves the bundled build/ files for every request
    // under this hostname; nothing here causes real network traffic to
    // the production domain for the app's own assets.) See
    // frontend/.env.production for the matching REACT_APP_API_URL/
    // REACT_APP_FRONTEND_URL change (same root cause, other half of the
    // fix - the apex domain 308-redirects to www, and a redirected CORS
    // preflight is a hard failure per spec, so both the origin AND the
    // request target need to land on www).
    hostname: 'www.givelaurelsfoundation.com',
    androidScheme: 'https',
    // Without this, Capacitor's default WebViewClient treats any
    // cross-origin navigation as foreign and hands it to
    // Intent.ACTION_VIEW (external browser) instead of loading it in the
    // WebView - see BridgeWebViewClient/Bridge.launchIntent() in
    // @capacitor/android. That matters here specifically because the
    // Easebuzz checkout is reached via a hidden-form POST
    // (MobilePayment.jsx / MobileBdmRegisterStudent.jsx,
    // form.method='POST'): ACTION_VIEW only carries a URI, never a
    // request body, so without allowlisting pay.easebuzz.in the POST
    // body (key/txnid/amount/hash) would be silently dropped and the
    // gateway would receive a bodyless GET. givelaurelsfoundation.com
    // (apex) stays listed too, purely for top-level navigation (e.g. if
    // a redirect chain touches it before landing on www) - ordinary
    // navigation follows redirects fine; it's specifically CORS
    // preflight that can't. Payment verification itself is unaffected
    // either way - the backend (payment.routes.js easebuzzReturn)
    // remains the sole source of truth regardless of which surface
    // renders the result page. Bank/OTP/UPI-intent domains beyond
    // Easebuzz's own are intentionally NOT listed here — they're
    // unenumerable per-issuer and per-user, so Capacitor's default
    // external-handoff for those hops is correct and left untouched (see
    // the Phase 5 report's Easebuzz section).
    allowNavigation: [
      'givelaurelsfoundation.com',
      'www.givelaurelsfoundation.com',
      'pay.easebuzz.in',
      'testpay.easebuzz.in',
    ],
  },
};

export default config;
