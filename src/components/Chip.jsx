const CHIP_STYLES = {
  product: "bg-chip-product text-chip-product-text",
  attribute: "bg-chip-attribute text-chip-attribute-text",
  supply: "bg-chip-supply text-chip-supply-text",
  default: "bg-chip-default text-chip-default-text",
};

export default function Chip({ label, type = "default", onRemove }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium ${CHIP_STYLES[type]}`}
    >
      {label}
      {onRemove && (
        <button onClick={onRemove} className="ml-1 opacity-60 hover:opacity-100">
          ×
        </button>
      )}
    </span>
  );
}
