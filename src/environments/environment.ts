export const environment = {
  HOST: 'http://localhost:5305',
  /**
   * Admin token sent as `X-Api-Key` on admin-only calls (delete contact photo). It ships in the
   * JavaScript bundle, so anyone using the app can read it. Set the real value at build time.
   */
  ADMIN_API_KEY: '',
};
