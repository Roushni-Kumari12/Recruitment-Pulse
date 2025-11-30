// src/components/DynamicField.js
import React from "react";
import Select from "react-select";

export default function DynamicField({ field, register, watch, setValue, error }) {
  // Convert invalid field names → valid JS keys
  const safeName = field.name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_]/g, "");

  const value = watch(safeName);

  const baseLabel = (
    <label className="text-gray-800 mb-1">
      {field.label}
      {field.required && <span className="text-red-500 ml-1">*</span>}
    </label>
  );

  const errorMsg = error && (
    <p className="text-sm text-red-600 mt-1">{error.message}</p>
  );

  /* ------------------------------- SELECT ------------------------------- */
  if (field.type === "select") {
    return (
      <div className="flex flex-col gap-1">
        {baseLabel}

        <select
          {...register(safeName, {
            required: field.required ? `${field.label} is required` : false,
          })}
          value={value || ""}
          onChange={(e) =>
            setValue(safeName, e.target.value, {
              shouldValidate: true,   // REQUIRED TO CLEAR ERROR
              shouldTouch: true,
            })
          }
          className="premium-input text-[14px] py-[5px] px-[10px] border border-gray-200 bg-gray-100"
        >
          <option value="" disabled>
            {field.placeholder || `Select ${field.label}`}
          </option>

          {field.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {errorMsg}
      </div>
    );
  }

  /* ---------------------------- MULTI SELECT ----------------------------- */
  if (field.type === "multi-select") {
    const options = field.options?.map((o) => ({ value: o.value, label: o.label }));

    return (
      <div className="flex flex-col gap-1">
        {baseLabel}

        {/* wrapper adds the visual Tailwind styles */}
        <div className="text-[15px] px-[10px] border bg-gray-100">
          <Select
            isMulti
            name={safeName}
            options={options}
            value={options?.filter((opt) => (value || []).includes(opt.value))}
            onChange={(selected) =>
              setValue(safeName, selected ? selected.map((s) => s.value) : [])
            }
            // small props to avoid react-select injecting extra padding
            className="react-select-inside"
            classNamePrefix="react-select"
            styles={{
              // keep these minimal so the wrapper controls visual look
              control: (base) => ({ ...base, background: "transparent", boxShadow: "none", border: "none", minHeight: "0" }),
              valueContainer: (base) => ({ ...base, padding: 0 }),
              indicatorsContainer: (base) => ({ ...base, padding: 0 }),
            }}
          />
        </div>

        {errorMsg}
      </div>
    );
  }

  /* ------------------------------- SWITCH ------------------------------- */
  if (field.type === "switch") {
    const options = ["Remote", "On-site", "Hybrid"];

    return (
      <div className="flex flex-col gap-1">
        <label className="text-gray-800 mb-1">
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </label>

        <div className="flex gap-3">
          {options.map((opt) => (
            <label key={opt} className="flex items-center gap-1 cursor-pointer">
              <input
                type="radio"
                value={opt}
                {...register(field.name, {
                  required: field.required ? `${field.label} is required` : false,
                })}
                checked={watch(field.name) === opt}
                onChange={(e) => setValue(field.name, e.target.value, { shouldValidate: true })}
                className="w-5 text-blue-600 border-gray-300"
              />
              <span className="text-[14px]">{opt}</span>
            </label>
          ))}
        </div>

        {error && <p className="text-sm text-red-600 mt-1">{error.message}</p>}
      </div>
    );
  }

  if (field.type === "number") {
    const maxLength = field.validations?.maxLength;

    return (
      <div className="flex flex-col mb-3">
        <label className="font-medium mb-1">
          {field.label} {field.required && <span className="text-red-500">*</span>}
        </label>

        <input
          type="text"
          placeholder={field.placeholder}
          {...register(field.name)}
          value={value || ""}
          onChange={(e) => {
            const val = e.target.value;

            // Allow only digits
            if (!/^\d*$/.test(val)) return;

            // Enforce maxLength
            if (maxLength && val.length > maxLength) return;

            setValue(field.name, val);
          }}
          className="border rounded p-2"
        />

        {error && <p className="text-red-500 text-sm">{error.message}</p>}
      </div>
    );
  }

  /* ------------------------------- TEXTAREA ------------------------------ */
  if (field.type === "textarea") {
    return (
      <div className="flex flex-col gap-1">
        {baseLabel}
        <textarea
          {...register(safeName, {
            required: field.required ? `${field.label} is required` : false,
          })}
          placeholder={field.placeholder}
          className="premium-input min-h-[50px] text-[15px] py-[3px] px-[10px] border border-gray-200 bg-gray-100"
        />
        {errorMsg}
      </div>
    );
  }

  /* -------------------------- DEFAULT INPUT TYPES ------------------------ */
  return (
    <div className="flex flex-col gap-1">
      {baseLabel}
      <input
        {...register(safeName, {
          required: field.required ? `${field.label} is required` : false,
          pattern:
            field.validations?.regex
              ? {
                value: new RegExp(field.validations.regex),
                message: "Invalid format",
              }
              : undefined,
        })}
        type={field.type}
        placeholder={field.placeholder}
        className="premium-input text-[15px] py-[3px] px-[10px] border border-gray-200 bg-gray-100"
      />
      {errorMsg}
    </div>
  );
}
