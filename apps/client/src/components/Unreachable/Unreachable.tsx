import { sharedTexts } from "../../services/sharedTexts";
import ReloadScreen from "../ReloadScreen";

import { texts } from "./texts";

// Shown instead of the login when the server cannot be reached, and nothing
// kept offline tells who is logged in.
export default function Unreachable() {
  const { title, explain } = texts();

  return (
    <ReloadScreen
      title={title}
      explain={explain}
      reload={sharedTexts().retry}
    />
  );
}
