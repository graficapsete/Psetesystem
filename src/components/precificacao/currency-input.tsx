"use client";

import { Input } from "@/components/ui/input";

/** Input que edita um valor em Reais mas mantém o estado subjacente em centavos (Int). */
export function CurrencyInput({
  value,
  onChange,
  ...props
}: {
  value: number | undefined;
  onChange: (centavos: number) => void;
} & Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type">) {
  return (
    <Input
      type="number"
      step="0.01"
      min="0"
      value={value !== undefined ? (value / 100).toFixed(2) : ""}
      onChange={(e) => {
        const reais = parseFloat(e.target.value);
        onChange(Number.isFinite(reais) ? Math.round(reais * 100) : 0);
      }}
      {...props}
    />
  );
}

/** Input que edita um percentual em % (ex.: 30) mas mantém o estado subjacente como fração (0.3). */
export function PercentInput({
  value,
  onChange,
  ...props
}: {
  value: number | undefined;
  onChange: (fracao: number) => void;
} & Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type">) {
  return (
    <Input
      type="number"
      step="0.1"
      min="0"
      value={value !== undefined ? (value * 100).toFixed(1) : ""}
      onChange={(e) => {
        const percentual = parseFloat(e.target.value);
        onChange(Number.isFinite(percentual) ? percentual / 100 : 0);
      }}
      {...props}
    />
  );
}
