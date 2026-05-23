import { useNavigate, useLocation } from "react-router-dom";
import { STEPS } from "../constants";
import { useMemeContext } from "../contexts/MemeContext";

interface Props {
  currentStep: number;
}

export function ProgressStepper({ currentStep }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const { dispatch } = useMemeContext();

  // Don't show active steps on non-flow pages
  const isSharePage = location.pathname.startsWith("/share/") || location.pathname.startsWith("/m/");
  const isFlowPage = ["/", "/editor"].includes(location.pathname);
  const effectiveStep = isFlowPage ? currentStep : 0;

  if (isSharePage) return null;

  const handleStepClick = (stepId: number) => {
    if (stepId >= effectiveStep) return;

    if (stepId === 1) {
      dispatch({ type: "RESET" });
      navigate("/");
    } else if (stepId === 2) {
      // Re-generate suggestions
      dispatch({ type: "REGENERATE" });
      navigate("/editor");
    } else if (stepId === 3) {
      // Go back to pick — keep suggestions, clear selection
      dispatch({ type: "SELECT_SUGGESTION", suggestion: null as any });
      dispatch({ type: "SET_STEP", step: 3 });
      navigate("/editor");
    } else if (stepId === 4) {
      dispatch({ type: "SET_STEP", step: 4 });
      navigate("/editor");
    }
  };

  return (
    <nav className="flex items-center justify-center gap-1 sm:gap-2 py-4 px-2" aria-label="Progress">
      {STEPS.map((step, i) => (
        <div key={step.id} className="flex items-center">
          <button
            onClick={() => handleStepClick(step.id)}
            disabled={step.id >= effectiveStep}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs sm:text-sm transition ${
              step.id === effectiveStep
                ? "bg-brand text-white"
                : step.id < effectiveStep
                ? "bg-brand/20 text-brand-light cursor-pointer hover:bg-brand/30"
                : "bg-surface-elevated text-gray-500 cursor-not-allowed"
            }`}
            aria-current={step.id === effectiveStep ? "step" : undefined}
            aria-label={`Step ${step.id}: ${step.label}`}
          >
            <span>{step.icon}</span>
            <span className="hidden sm:inline">{step.label}</span>
          </button>
          {i < STEPS.length - 1 && (
            <div className={`w-4 sm:w-8 h-0.5 mx-1 ${step.id < effectiveStep ? "bg-brand" : "bg-gray-700"}`} />
          )}
        </div>
      ))}
    </nav>
  );
}
