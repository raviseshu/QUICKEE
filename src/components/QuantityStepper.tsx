import { MinusIcon, PlusIcon } from "./Icons";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  max?: number;
}

export function QuantityStepper({
  value,
  onChange,
  label,
  max = 99,
}: QuantityStepperProps) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        aria-label={`Decrease ${label.toLowerCase()}`}
      >
        <MinusIcon />
      </button>
      <span className="stepper-value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="stepper-btn"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
      >
        <PlusIcon />
      </button>
    </div>
  );
}