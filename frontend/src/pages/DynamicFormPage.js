// src/pages/DynamicFormPage.js
import React, { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import DynamicField from "../components/DynamicField";

export default function DynamicFormPage() {
  const navigate = useNavigate();
  const [showOverlay, setShowOverlay] = useState(false);
  const [submitMessage, setSubmitMessage] = useState(null);

  // Fetch form schema
  const formSchemaQuery = useQuery({
    queryKey: ["form-schema"],
    queryFn: async () => {
      const res = await fetch("http://localhost:8000/api/form-schema");
      if (!res.ok) throw new Error("Failed to load schema");
      return res.json();
    },
  });

  const { register, handleSubmit, setValue, watch, setError, reset, formState: { errors, isValid },
  } = useForm({
    mode: "onChange",
  });

  // Set default values from schema
  useEffect(() => {
    if (!formSchemaQuery.data) return;
    const defaults = {};

    formSchemaQuery.data.fields.forEach((f) => {
      defaults[f.name] =
        f.type === "multi-select" ? [] : f.type === "switch" ? false : "";
    });

    reset(defaults);
  }, [formSchemaQuery.data]);

  // Submit mutation
  const submitMutation = useMutation({
    mutationFn: async (payload) => {
      await new Promise((r) => setTimeout(r, 2000)); // fake delay

      const res = await fetch("http://localhost:8000/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok) throw result;
      return result;
    },

    onSuccess: () => {
      setSubmitMessage({ type: "success", text: "Form submitted successfully!" });
      setTimeout(() => {
        setShowOverlay(false);
        navigate("/submissions");
      }, 1500);
    },

    onError: (err) => {
      setShowOverlay(false);
      setSubmitMessage({
        type: "error",
        text: err.message || "Submission failed. Please try again.",
      });

      if (err?.errors) {
        for (const [field, msg] of Object.entries(err.errors)) {
          setError(field, { type: "server", message: msg });
        }
      }
    },
  });

  const onSubmit = (data) => {
    const transformed = {};
    formSchemaQuery.data.fields.forEach((field) => {
      const val = data[field.name];
      if (field.type === "multi-select") transformed[field.name] = val || [];
      else if (field.type === "number") transformed[field.name] = val ? Number(val) : null;
      else if (field.type === "switch") transformed[field.name] = !!val;
      else transformed[field.name] = val;
    });

    setSubmitMessage(null);
    setShowOverlay(true);
    submitMutation.mutate(transformed);
  };

  if (formSchemaQuery.isLoading)
    return <div className="mt-10 text-center animate-pulse">Loading form...</div>;

  const schema = formSchemaQuery.data;

  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 relative m-[30px]">

      {/* ---------------- OVERLAY ---------------- */}
      {showOverlay && (
        <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-lg flex flex-col items-center gap-4">

            {/* SPINNER should only show while NO message */}
            {!submitMessage && (
              <div className="loader rounded-full border-4 border-t-4 border-gray-200 h-12 w-12"></div>
            )}

            {/* Show "Submitting your data..." only BEFORE success */}
            {!submitMessage && (
              <p className="text-lg font-semibold">Submitting your data...</p>
            )}

            {/* SUCCESS / ERROR MESSAGE */}
            {submitMessage && (
              <p
                className={`mt-2 font-semibold text-lg ${submitMessage.type === "success"
                    ? "text-green-600"
                    : "text-red-600"
                  }`}
              >
                {submitMessage.text}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ---------------- FORM UI ---------------- */}
      <div className="max-w-2xl mx-auto bg-white shadow-xl rounded-2xl p-8">
        <h1 className="text-3xl font-bold mb-2">{schema.title}</h1>
        <p className="text-gray-600 mb-6">{schema.description}</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {schema.fields.map((field) => (
            <DynamicField
              key={field.name}
              field={field}
              register={register}
              setValue={setValue}
              watch={watch}
              error={errors[field.name]}
            />
          ))}

          <button
            type="submit"
            disabled={!isValid || submitMutation.isLoading}
            className="py-2 bg-blue-600 text-white font-semibold disabled:opacity-50 mt-[23px] mx-[150px] w-1/2"
          >
            Submit
          </button>
        </form>
      </div>

      <style>{`
        .loader {
          border-top-color: #3498db;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
