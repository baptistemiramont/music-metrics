declare module "*.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

// Set by variables.js, which scripts/run/variables.sh writes when the web
// container starts.
interface Window {
  API_ENDPOINT: string;
}
