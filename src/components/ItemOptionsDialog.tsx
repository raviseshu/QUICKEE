import { useEffect, useState, type FormEvent } from "react";
import type { Product } from "../types";
import { discountPercent, formatMoney } from "../lib/format";
import { CheckIcon } from "./Icons";
import { Dialog } from "./Dialog";
import { QuantityStepper } from "./QuantityStepper";

interface ItemOptionsDialogProps {
  product: Product;
  open: boolean;
  mode: "add" | "edit";
  initialVariantId?: string;
  initialQty?: number;
  onClose: () => void;
  onSubmit: (variantId: string, qty: number) => void;
}

export function ItemOptionsDialog({
  product,
  open,
  mode,
  initialVariantId,
  initialQty = 1,
  onClose,
  onSubmit,
}: ItemOptionsDialogProps) {
  const [variantId, setVariantId] = useState(
    initialVariantId ?? product.variants[0]?.id ?? ""
  );
  const [qty, setQty] = useState(initialQty);

  useEffect(() => {
    if (!open) return;
    setVariantId(initialVariantId ?? product.variants[0]?.id ?? "");
    setQty(mode === "edit" ? Math.max(1, initialQty) : 1);
  }, [open, product.id, product.variants, mode, initialVariantId, initialQty]);

  const selectedVariant =
    product.variants.find((variant) => variant.id === variantId) ??
    product.variants[0];

  if (!selectedVariant) return null;

  const unitPrice = product.price + selectedVariant.priceDelta;
  const total = unitPrice * qty;
  const savings = (product.mrp - unitPrice) * qty;
  const discount = discountPercent(unitPrice, product.mrp);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit(selectedVariant.id, qty);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={mode === "edit" ? "Edit item" : "Add to bag"}
      description={
        mode === "edit"
          ? `Adjust the ${product.variantType.toLowerCase()} or quantity for ${product.name}.`
          : `Choose a ${product.variantType.toLowerCase()} and quantity for ${product.name}.`
      }
      footer={
        <button type="submit" form="item-options-form" className="btn btn-primary btn-block">
          {mode === "edit" ? "Update item" : "Add to bag"}
          <span className="btn-amount">{formatMoney(total)}</span>
        </button>
      }
    >
      <form
        id="item-options-form"
        onSubmit={handleSubmit}
        className="item-options"
      >
        <div className="item-options-head">
          <img
            className="item-options-image"
            src={product.image}
            alt=""
            width="900"
            height="1125"
          />
          <div>
            <p className="eyebrow">
              {product.brand} · {product.category}
            </p>
            <h3 className="item-options-name">{product.name}</h3>
            <div className="item-options-price">
              <strong>{formatMoney(unitPrice)}</strong>
              <del>{formatMoney(product.mrp)}</del>
              <span>{discount}% off</span>
            </div>
          </div>
        </div>

        <fieldset className="variant-picker">
          <legend>Choose {product.variantType}</legend>
          <div className="variant-options">
            {product.variants.map((variant) => {
              const price = product.price + variant.priceDelta;
              return (
                <label
                  key={variant.id}
                  className={`variant-option${variant.id === selectedVariant.id ? " is-selected" : ""}`}
                >
                  <input
                    type="radio"
                    name="variant"
                    value={variant.id}
                    checked={variant.id === selectedVariant.id}
                    onChange={() => setVariantId(variant.id)}
                  />
                  <span className="variant-label">{variant.label}</span>
                  {variant.priceDelta !== 0 && (
                    <span className="variant-delta">
                      {variant.priceDelta > 0 ? "+" : ""}
                      {formatMoney(variant.priceDelta)}
                    </span>
                  )}
                  {price < product.mrp && (
                    <span className="variant-save">
                      {discountPercent(price, product.mrp)}% off
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="item-options-bottom">
          <div className="item-options-qty">
            <span className="field-label" id="item-qty-label">
              Quantity
            </span>
            <QuantityStepper
              value={qty}
              onChange={setQty}
              label={`${product.name} quantity`}
            />
          </div>
          <div className="item-options-total">
            <span>Total</span>
            <strong>{formatMoney(total)}</strong>
          </div>
        </div>

        {savings > 0 && (
          <p className="item-options-save">
            <CheckIcon /> You save {formatMoney(savings)} on this item.
          </p>
        )}
      </form>
    </Dialog>
  );
}