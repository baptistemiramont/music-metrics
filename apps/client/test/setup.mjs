// Loaded before each test file: the interface starts in American English,
// whatever the language of the machine, which Node reports in
// navigator.languages as a browser does

import { setLanguage } from "../src/services/language.ts";

setLanguage("en", "en-US");
