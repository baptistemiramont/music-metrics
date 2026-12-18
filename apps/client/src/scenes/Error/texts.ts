import { translated } from "../../services/language";

const en = {
  apiEndpoint: {
    title: "API Endpoint is not set up correctly",
    reached:
      "This request should have reached the backend, but was handled by the frontend instead.",
    // Around the name of the variable
    usuallyBefore: "This is usually because your ",
    usuallyAfter:
      " variable points to the frontend instead of the backend. Please double-check your configuration.",
    current: "The current configuration is:",
  },
  registrationsDisabled: {
    title: "Registrations are disabled",
    explain:
      "Cannot register any new account for the moment. Any admin account on this installation can enable the registrations back.",
  },
};

const fr: typeof en = {
  apiEndpoint: {
    title: "Le point d'accès de l'API est mal configuré",
    reached:
      "Cette requête aurait dû arriver au backend, mais c'est le frontend qui l'a traitée.",
    usuallyBefore: "En général, c'est que ta variable ",
    usuallyAfter:
      " pointe vers le frontend au lieu du backend. Vérifie ta configuration.",
    current: "La configuration actuelle :",
  },
  registrationsDisabled: {
    title: "Les inscriptions sont fermées",
    explain:
      "Impossible de créer un nouveau compte pour le moment. N'importe quel compte admin de cette installation peut rouvrir les inscriptions.",
  },
};

export const texts = translated(en, fr);
