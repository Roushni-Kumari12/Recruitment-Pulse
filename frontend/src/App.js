import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import DynamicFormPage from "./pages/DynamicFormPage";
import SubmissionsPage from "./pages/SubmissionsPage";

export default function App() {
  return (
    <div>
      <header className="p-4 bg-gray-100 shadow-sm">
        <div className="container flex items-center justify-between">
          <h1 className="text-xl font-semibold">Dynamic Form Builder</h1>
          <nav className="space-x-4">
            <Link to="/" className="text-gray-500 hover:text-blue-600">Form</Link>
            <Link to="/submissions" className="text-gray-500 hover:text-blue-600">Submissions</Link>
          </nav>
        </div>
      </header>

      <main className="container-xl mt-6">
        <Routes>
          <Route path="/" element={<DynamicFormPage />} />
          <Route path="/submissions" element={<SubmissionsPage />} />
        </Routes>
      </main>
    </div>
  );
}
