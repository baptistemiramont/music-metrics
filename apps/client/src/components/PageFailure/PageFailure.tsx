import FullscreenCentered from "../FullscreenCentered";
import RetryButton from "../RetryButton";
import Text from "../Text";
import { texts } from "./texts";

interface PageFailureProps {
  // The server has nothing to show there: asking again would not help
  missing: boolean;
}

// Stands for a page whose main call failed
export default function PageFailure({ missing }: PageFailureProps) {
  const t = texts();

  return (
    <FullscreenCentered>
      <Text element="h1" size="pagetitle">
        {missing ? t.missing : t.failed}
      </Text>
      {!missing && <RetryButton />}
    </FullscreenCentered>
  );
}
