// src/pages/SubmissionsPage.js
import React from "react";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { fetchSubmissions } from "../api/client";

function ViewModal({ item, onClose }) {
  if (!item) return null;

  const data = item.data || {};

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      {/* <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full overflow-hidden animate-fadeIn"> */}
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl overflow-hidden animate-fadeIn">

        {/* Header */}
        <div className="flex justify-between items-center px-5 py-3 border-b bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-800">
            Submission Details
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            ✕
          </button>
        </div>

        {/* Information Block */}
        <div className="px-6 py-2 text-sm text-gray-600 border-b bg-gray-50 text-[15px] flex justify-between">
          <div><strong>ID:</strong> {item.id.slice(0, 8)}
          </div>
          <div><strong>Created at:</strong> {dayjs(item.createdAt).format("YYYY-MM-DD HH:mm:ss")}</div>
        </div>

        {/* Data List */}
        <div className="px-6 py-4 space-y-4">
          {Object.entries(data).map(([key, value]) => (
            <div
              key={key}
              className="grid grid-cols-3 border-b pb-3"
            >
              <div className="font-medium text-gray-700 capitalize text-[15px] font-bold">
                {key.replace(/_/g, " ")}
              </div>

              <div className="text-gray-900 text-[15px]">
                {typeof value === "object" ? (
                  <div className="text-sm overflow-auto max-h-48">
                    {Array.isArray(value)
                      ? value.join(", ")
                      : Object.entries(value).map(([k, v]) => (
                        <div key={k} className="flex gap-2">
                          <span className="text-gray-600 capitalize">{k}:</span>
                          <span>{String(v)}</span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <span>{String(value)}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-2 border-t bg-gray-50 text-right">
          <button
            onClick={onClose}
            className="px-2 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-[15px]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}


export default function SubmissionsPage() {
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(10);
  const [sortOrder, setSortOrder] = React.useState("desc");
  const [selected, setSelected] = React.useState(null);

  // ✅ CORRECTED TanStack Query v5 syntax
  const { data, isLoading, isError } = useQuery({
    queryKey: ["submissions", page, limit, sortOrder],
    queryFn: () =>
      fetchSubmissions({
        page,
        limit,
        sortBy: "createdAt",
        sortOrder,
      }),
    keepPreviousData: true,
  });

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  if (isLoading) return <div className="p-4">Loading submissions...</div>;
  if (isError) return <div className="p-4 text-red-600">Failed to load submissions</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <label className="mr-2 text-[15px]">Items per page:</label>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="border rounded"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="flex items-center gap-4">
          {/* <button
            onClick={() => setSortOrder((s) => (s === "desc" ? "asc" : "desc"))}
            className="px-3 py-1 border rounded"
          >
            Sort createdAt: {sortOrder}
          </button> */}
          <button
            onClick={() => setSortOrder((s) => (s === "desc" ? "asc" : "desc"))}
            className="px-2 py-0 border rounded flex items-center gap-2 text-[15px]"
          >
            <span>Sort by Date:</span>
            <span className="text-lg">
              {sortOrder === "asc" ? "▲" : "▼"}
            </span>
          </button>

          <span className="text-[15px]">Total: {total}</span>
        </div>
      </div>

      {items.length === 0 ? (
        <div>No submissions yet.</div>
      ) : (
        <table className="w-full border-collapse border">
          <thead>
            <tr className="bg-gray-50">
              <th className="p-2 border text-left text-[15px]">Submission ID</th>
              <th className="p-2 border text-left text-[15px]">Created Date</th>
              <th className="p-2 border text-center text-[15px]">View</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b">
                <td className="p-2 font-mono text-[15px]">{item.id.slice(0, 8)}
                </td>
                <td className="p-2 text-[15px]">
                  {dayjs(item.createdAt).format("YYYY-MM-DD HH:mm:ss")}
                </td>
                <td className="p-2 text-center">
                  <button
                    onClick={() => setSelected(item)}
                    className="px-2 py-1 bg-blue-600 text-white rounded text-[15px] hover:bg-blue-700"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Pagination */}
      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-[15px]">
        <div>
          Page {page} of {totalPages} — Total {total}
        </div>

        <div className="flex items-center gap-2">
          {/* Prev Button */}
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded disabled:opacity-50 text-[15px] hover:bg-blue-700 hover:text-white"
          >
            Prev
          </button>

          {/* Page Numbers */}
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => {
              // Show first, last, current, and neighbors
              if (p === 1 || p === totalPages) return true;
              if (Math.abs(p - page) <= 1) return true;
              return false;
            })
            .reduce((acc, p, idx, arr) => {
              if (idx > 0 && p - arr[idx - 1] > 1) {
                acc.push("ellipsis-" + p);
              }
              acc.push(p);
              return acc;
            }, [])
            .map((p, idx) =>
              typeof p === "string" ? (
                <span key={p} className="px-2">...</span>
              ) : (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`px-3 py-1 border rounded text-[15px] hover:bg-blue-700 hover:text-white ${page === p ? "bg-blue-600 text-white" : ""
                    }`}
                >
                  {p}
                </button>
              )
            )}

          {/* Next Button */}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1 border rounded disabled:opacity-50 text-[15px] hover:bg-blue-700 hover:text-white"
          >
            Next
          </button>
        </div>
      </div>


      <ViewModal item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
