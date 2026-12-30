import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "../../services/hooks/useNavigate";
import { landingShows } from "../../services/landing";
import { selectUser } from "../../services/redux/modules/user/selector";

// The address of the landing page in French, which index.html draws by itself:
// the app only takes an account to its home
export default function FrenchLanding() {
  const user = useSelector(selectUser);
  const navigate = useNavigate();

  useEffect(() => {
    if (user || !landingShows()) {
      navigate("/");
    }
  }, [navigate, user]);

  return null;
}
