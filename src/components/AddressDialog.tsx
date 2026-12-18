import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Address } from "../types";
import { validateAddress, type AddressInput } from "../lib/validate";
import { Dialog } from "./Dialog";

interface AddressDialogProps {
  open: boolean;
  mode: "edit" | "new";
  initialAddress?: Address;
  onClose: () => void;
  onSave: (input: Omit<Address, "id">) => void;
}

const blankAddress: Omit<Address, "id"> = {
  name: "",
  line: "",
  city: "",
  state: "",
  pincode: "",
  landmark: "",
};

export function AddressDialog({
  open,
  mode,
  initialAddress,
  onClose,
  onSave,
}: AddressDialogProps) {
  const [form, setForm] = useState<AddressInput>(
    initialAddress
      ? {
          name: initialAddress.name,
          line: initialAddress.line,
          city: initialAddress.city,
          state: initialAddress.state,
          pincode: initialAddress.pincode,
          landmark: initialAddress.landmark ?? "",
        }
      : blankAddress
  );
  const [errors, setErrors] = useState<ReturnType<typeof validateAddress>>({});
  const [showErrors, setShowErrors] = useState(false);

  const update = (field: keyof AddressInput) => (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    if (showErrors && errors[field]) {
      setErrors((current) => ({ ...current, [field]: undefined }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateAddress(form);
    if (Object.keys(result).length > 0) {
      setErrors(result);
      setShowErrors(true);
      return;
    }
    onSave({
      name: form.name.trim(),
      line: form.line.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      landmark: form.landmark?.trim() || undefined,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={mode === "edit" ? "Change address" : "Add a new address"}
      description="This is a demo address store. Nothing is sent anywhere."
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="address-form" className="btn btn-primary">
            {mode === "edit" ? "Save address" : "Add address"}
          </button>
        </>
      }
    >
      <form
        id="address-form"
        className="address-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="field">
          <label htmlFor="address-name">Full name</label>
          <input
            id="address-name"
            value={form.name}
            onChange={update("name")}
            autoComplete="name"
            aria-invalid={showErrors && Boolean(errors.name)}
            aria-describedby={showErrors && errors.name ? "address-name-error" : undefined}
          />
          {showErrors && errors.name && (
            <p id="address-name-error" className="field-error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="address-line">Address</label>
          <input
            id="address-line"
            value={form.line}
            onChange={update("line")}
            placeholder="House, street, area"
            autoComplete="address-line1"
            aria-invalid={showErrors && Boolean(errors.line)}
            aria-describedby={showErrors && errors.line ? "address-line-error" : undefined}
          />
          {showErrors && errors.line && (
            <p id="address-line-error" className="field-error" role="alert">
              {errors.line}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="address-landmark">Landmark (optional)</label>
          <input
            id="address-landmark"
            value={form.landmark ?? ""}
            onChange={update("landmark")}
            placeholder="Near a shop, building, etc."
            autoComplete="address-line2"
          />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="address-city">City</label>
            <input
              id="address-city"
              value={form.city}
              onChange={update("city")}
              autoComplete="address-level2"
              aria-invalid={showErrors && Boolean(errors.city)}
              aria-describedby={showErrors && errors.city ? "address-city-error" : undefined}
            />
            {showErrors && errors.city && (
              <p id="address-city-error" className="field-error" role="alert">
                {errors.city}
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="address-state">State</label>
            <input
              id="address-state"
              value={form.state}
              onChange={update("state")}
              autoComplete="address-level1"
              aria-invalid={showErrors && Boolean(errors.state)}
              aria-describedby={showErrors && errors.state ? "address-state-error" : undefined}
            />
            {showErrors && errors.state && (
              <p id="address-state-error" className="field-error" role="alert">
                {errors.state}
              </p>
            )}
          </div>
        </div>

        <div className="field">
          <label htmlFor="address-pincode">Pincode</label>
          <input
            id="address-pincode"
            inputMode="numeric"
            maxLength={6}
            value={form.pincode}
            onChange={update("pincode")}
            autoComplete="postal-code"
            placeholder="560034"
            aria-invalid={showErrors && Boolean(errors.pincode)}
            aria-describedby={showErrors && errors.pincode ? "address-pincode-error" : undefined}
          />
          {showErrors && errors.pincode && (
            <p id="address-pincode-error" className="field-error" role="alert">
              {errors.pincode}
            </p>
          )}
        </div>
      </form>
    </Dialog>
  );
}