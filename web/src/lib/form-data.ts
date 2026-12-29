// Form inputs are always text. These turn them into what the API expects.

// An empty box becomes null, which clears the value
export function textOrNull(data: FormData, name: string) {
  const value = String(data.get(name) ?? "").trim();
  return value === "" ? null : value;
}

export function numberOrNull(data: FormData, name: string) {
  const value = textOrNull(data, name);
  return value === null ? null : Number(value);
}

export const isChecked = (data: FormData, name: string) => data.get(name) === "on";
