type Props = {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number | null;
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
};

export function Field({ label, name, type = "text", defaultValue, required, placeholder, options }: Props) {
  const cls = "mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-green-700 focus:outline-none";
  return (
    <label className="block text-sm font-medium text-zinc-800">
      {label}
      {options ? (
        <select name={name} defaultValue={defaultValue ?? ""} required={required} className={cls}>
          <option value="">Choose…</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea name={name} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} rows={4} className={cls} />
      ) : (
        <input name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} className={cls} />
      )}
    </label>
  );
}

export function Button({ children, pending }: { children: React.ReactNode; pending?: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-md bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}

export function Notice({ error, message }: { error?: string; message?: string }) {
  if (error) return <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>;
  if (message) return <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">{message}</p>;
  return null;
}
