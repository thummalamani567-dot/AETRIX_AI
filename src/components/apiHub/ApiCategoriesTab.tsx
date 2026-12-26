import React, { useState } from "react";
import { FolderOpen, Search } from "lucide-react";
import type { ApiCategory } from "../../types/apiHub";

export default function ApiCategoriesTab({
  categories,
  onSelectCategory,
}: {
  categories: ApiCategory[];
  onSelectCategory: (categoryId: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const visible = categories.filter((c) =>
    c.name.toLowerCase().includes(filter.trim().toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4 pb-8">
      <div className="relative">
        <Search className="w-4 h-4 text-[#8B91A0] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter categories..."
          className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#181C23] border border-[#31353D] text-sm text-[#E0E2ED] placeholder-[#8B91A0] focus:outline-none focus:border-[#0A84FF]"
        />
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl bg-[#181C23] border border-[#31353D] py-12 text-center text-sm text-[#8B91A0]">
          No categories found.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {visible.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className="text-left rounded-2xl bg-[#181C23] border border-[#31353D] hover:border-[#0A84FF]/50 p-4 flex flex-col gap-2 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <FolderOpen className="w-4 h-4 text-[#0A84FF]" />
                <span className="text-[11px] font-semibold text-[#C0C6D6]">
                  {cat.totalCount}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#E0E2ED] leading-snug">
                {cat.name}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-[#8B91A0] mt-auto">
                <span className="text-emerald-400/90">{cat.enabledCount} enabled</span>
                {cat.activeCount > 0 && (
                  <span>· {cat.activeCount} active</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
