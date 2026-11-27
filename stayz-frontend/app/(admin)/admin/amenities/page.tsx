'use client';

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Sparkles,
  Plus,
  Search,
  Edit2,
  Trash2,
  Home,
  AlertCircle,
  X,
  Loader2,
  Tag,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { amenitiesApi } from '@/lib/api';
import type { Amenity } from '@/types';
import { getErrorMessage } from '@/lib/api/client';
import { AMENITY_ICON_OPTIONS, AmenityIcon } from '@/components/ui/amenity-icon';

type FilterTab = 'ALL' | 'IN_USE' | 'UNUSED';
type SortField = 'NAME_ASC' | 'NAME_DESC' | 'USAGE_DESC' | 'USAGE_ASC' | 'ID_ASC' | 'ID_DESC';

export default function AdminAmenitiesPage() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('ALL');
  const [sortField, setSortField] = useState<SortField>('NAME_ASC');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAmenity, setEditingAmenity] = useState<Amenity | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [iconInput, setIconInput] = useState('Sparkles');
  const [iconSearch, setIconSearch] = useState('');

  const [deletingAmenity, setDeletingAmenity] = useState<Amenity | null>(null);

  // Fetch amenities
  const {
    data: amenities = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['amenities'],
    queryFn: amenitiesApi.getAll,
  });

  // Create mutation
  const createMutation = useMutation({
    mutationFn: ({ name, icon }: { name: string; icon: string }) =>
      amenitiesApi.create({ name: name.trim(), icon }),
    onSuccess: (newAmenity) => {
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
      toast.success(`Amenity "${newAmenity.name}" created successfully.`);
      closeModal();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to create amenity.');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, name, icon }: { id: number; name: string; icon: string }) =>
      amenitiesApi.update(id, { name: name.trim(), icon }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
      toast.success(`Amenity updated to "${updated.name}".`);
      closeModal();
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to update amenity.');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => amenitiesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['amenities'] });
      toast.success('Amenity deleted.');
      setDeletingAmenity(null);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err) || 'Failed to delete amenity.');
    },
  });

  const openCreateModal = () => {
    setEditingAmenity(null);
    setNameInput('');
    setIconInput('Sparkles');
    setIconSearch('');
    setIsModalOpen(true);
  };

  const openEditModal = (amenity: Amenity) => {
    setEditingAmenity(amenity);
    setNameInput(amenity.name);
    setIconInput(amenity.icon || 'Sparkles');
    setIconSearch('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAmenity(null);
    setNameInput('');
    setIconInput('Sparkles');
    setIconSearch('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      toast.error('Amenity name cannot be empty.');
      return;
    }
    if (editingAmenity) {
      updateMutation.mutate({ id: editingAmenity.id, name: nameInput, icon: iconInput });
    } else {
      createMutation.mutate({ name: nameInput, icon: iconInput });
    }
  };

  const filteredIcons = useMemo(() => {
    const q = iconSearch.toLowerCase().trim();
    if (!q) return AMENITY_ICON_OPTIONS;
    return AMENITY_ICON_OPTIONS.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.name.toLowerCase().includes(q) ||
        opt.category.toLowerCase().includes(q)
    );
  }, [iconSearch]);

  const selectedIconOption = useMemo(
    () => AMENITY_ICON_OPTIONS.find((opt) => opt.name === iconInput),
    [iconInput]
  );

  // Metrics
  const stats = useMemo(() => {
    const total = amenities.length;
    const inUse = amenities.filter((a) => (a.usageCount ?? 0) > 0).length;
    const unused = total - inUse;
    return { total, inUse, unused };
  }, [amenities]);

  // Filter & sort
  const filteredAmenities = useMemo(() => {
    return amenities
      .filter((a) => {
        // Tab filter
        if (filterTab === 'IN_USE' && (a.usageCount ?? 0) === 0) return false;
        if (filterTab === 'UNUSED' && (a.usageCount ?? 0) > 0) return false;

        // Search
        if (search.trim()) {
          const q = search.toLowerCase().trim();
          return a.name.toLowerCase().includes(q) || String(a.id).includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortField === 'NAME_ASC') return a.name.localeCompare(b.name);
        if (sortField === 'NAME_DESC') return b.name.localeCompare(a.name);
        if (sortField === 'USAGE_DESC') return (b.usageCount ?? 0) - (a.usageCount ?? 0);
        if (sortField === 'USAGE_ASC') return (a.usageCount ?? 0) - (b.usageCount ?? 0);
        if (sortField === 'ID_ASC') return a.id - b.id;
        if (sortField === 'ID_DESC') return b.id - a.id;
        return 0;
      });
  }, [amenities, filterTab, search, sortField]);

  return (
    <div className="p-6 sm:p-8 space-y-8 max-w-[1400px]">
      {/* ── Page Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight text-charcoal">
              Amenities Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-burgundy/10 text-burgundy border border-burgundy/20">
              {stats.total} Total
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Configure global property amenities available for hosts to assign to their listings
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-burgundy text-white text-xs sm:text-sm font-semibold shadow-[2px_2px_0_#E8A838] hover:shadow-[1px_1px_0_#E8A838] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus size={16} />
          <span>Add Amenity</span>
        </button>
      </div>

      {/* ── Stats Summary Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Amenities */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Total Amenities
            </p>
            <p className="text-2xl font-display font-black text-charcoal mt-0.5">
              {stats.total}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">Available platform-wide</p>
          </div>
        </div>

        {/* In Use */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Home size={22} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              In Use by Listings
            </p>
            <p className="text-2xl font-display font-black text-emerald-700 mt-0.5">
              {stats.inUse}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">Used in active properties</p>
          </div>
        </div>

        {/* Unused */}
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-stone-100 text-stone-600 flex items-center justify-center shrink-0">
            <Tag size={22} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
              Unused Amenities
            </p>
            <p className="text-2xl font-display font-black text-stone-700 mt-0.5">
              {stats.unused}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">Eligible for safe removal</p>
          </div>
        </div>
      </div>

      {/* ── Search & Filter Controls ─────────────────────────────── */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-2xl self-start border border-stone-200/80">
          <button
            type="button"
            onClick={() => setFilterTab('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterTab === 'ALL'
                ? 'bg-white text-charcoal shadow-xs'
                : 'text-stone-500 hover:text-charcoal'
            }`}
          >
            All ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('IN_USE')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterTab === 'IN_USE'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-stone-500 hover:text-charcoal'
            }`}
          >
            In Use ({stats.inUse})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('UNUSED')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterTab === 'UNUSED'
                ? 'bg-white text-stone-700 shadow-xs'
                : 'text-stone-500 hover:text-charcoal'
            }`}
          >
            Unused ({stats.unused})
          </button>
        </div>

        {/* Search input & Sort dropdown */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative min-w-[260px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search amenities by name or ID..."
              className="w-full pl-9 pr-9 py-2 rounded-xl text-xs bg-white border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-charcoal"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 bg-white border border-stone-200 rounded-xl px-3 py-1.5 shadow-2xs">
            <ArrowUpDown size={14} className="text-stone-400 shrink-0" />
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as SortField)}
              className="text-xs bg-transparent text-stone-700 font-semibold focus:outline-none cursor-pointer pr-1"
            >
              <option value="NAME_ASC">Name (A &rarr; Z)</option>
              <option value="NAME_DESC">Name (Z &rarr; A)</option>
              <option value="USAGE_DESC">Most Used First</option>
              <option value="USAGE_ASC">Least Used First</option>
              <option value="ID_ASC">ID (Oldest First)</option>
              <option value="ID_DESC">ID (Newest First)</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Table Container ──────────────────────────────────────── */}
      <div className="bg-white border border-stone-200 rounded-3xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-stone-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-12 text-center">
            <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-charcoal">Failed to load amenities</p>
            <p className="text-xs text-stone-500 mt-1">
              Please check your connection or verify you have administrator permissions.
            </p>
          </div>
        ) : filteredAmenities.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-3">
              <Sparkles size={24} />
            </div>
            <p className="text-sm font-bold text-charcoal">No amenities found</p>
            <p className="text-xs text-stone-500 mt-1">
              {search
                ? `No results match "${search}". Try clearing your search.`
                : 'Get started by creating your first global amenity.'}
            </p>
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors"
              >
                Clear Search
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-burgundy text-white hover:bg-burgundy/90 transition-colors"
              >
                + Add Amenity
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50/70 border-b border-stone-200 text-stone-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-5">Amenity</th>
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">Listings Using</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredAmenities.map((amenity) => {
                  const usage = amenity.usageCount ?? 0;
                  const isUsed = usage > 0;

                  return (
                    <tr
                      key={amenity.id}
                      className="hover:bg-stone-50/60 transition-colors group"
                    >
                      {/* Name */}
                      <td className="py-3.5 px-5 font-semibold text-charcoal">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-burgundy/5 text-burgundy flex items-center justify-center shrink-0 border border-burgundy/10">
                            <AmenityIcon name={amenity.icon} className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-sm font-bold text-charcoal block">
                              {amenity.name}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* ID */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-stone-500">
                        #{amenity.id}
                      </td>

                      {/* Listings Using */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              isUsed ? 'text-charcoal' : 'text-stone-400'
                            }`}
                          >
                            {usage} {usage === 1 ? 'stay' : 'stays'}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {isUsed ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            In Use
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600 border border-stone-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-stone-400 shrink-0" />
                            Unused
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {/* Edit button */}
                          <button
                            type="button"
                            onClick={() => openEditModal(amenity)}
                            className="p-1.5 rounded-lg border border-stone-200 hover:border-stone-300 text-stone-600 hover:text-charcoal hover:bg-stone-50 transition-colors cursor-pointer shadow-2xs"
                            title={`Edit "${amenity.name}"`}
                          >
                            <Edit2 size={13} />
                          </button>

                          {/* Delete button */}
                          <button
                            type="button"
                            onClick={() => setDeletingAmenity(amenity)}
                            className="p-1.5 rounded-lg border border-rose-200 hover:border-rose-300 text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer shadow-2xs"
                            title={
                              isUsed
                                ? `Used by ${usage} accommodation(s) — deletion will be blocked by backend`
                                : `Delete "${amenity.name}"`
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table footer info */}
        {!isLoading && filteredAmenities.length > 0 && (
          <div className="px-5 py-3 border-t border-stone-100 bg-stone-50/50 flex items-center justify-between text-[11px] text-stone-500 font-medium">
            <span>
              Showing {filteredAmenities.length} of {amenities.length} amenities
            </span>
            <span className="hidden sm:inline">
              Changes reflect immediately on listing creation & edit pages
            </span>
          </div>
        )}
      </div>

      {/* ── Create / Edit Modal ──────────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div className="absolute inset-0" onClick={closeModal} />

          <div
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              disabled={createMutation.isPending || updateMutation.isPending}
              onClick={closeModal}
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:text-charcoal hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              <X size={18} />
            </button>

            {/* Header */}
            <div className="flex items-start gap-3.5 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-burgundy/10 text-burgundy flex items-center justify-center shrink-0 border border-burgundy/20">
                <AmenityIcon name={iconInput} className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-display font-bold text-charcoal">
                  {editingAmenity ? 'Edit Amenity' : 'Add New Amenity'}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {editingAmenity
                    ? `Update name and icon for amenity #${editingAmenity.id}`
                    : 'Create a new amenity available for all listings'}
                </p>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                  Amenity Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. High-speed WiFi, Heated Pool, Sea View"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy text-sm"
                />
                <p className="text-[11px] text-stone-400 mt-1.5">
                  Must be unique. Capitalize words cleanly (e.g. &quot;Air Conditioning&quot;).
                </p>
              </div>

              {/* Icon Picker */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                    Amenity Icon
                  </label>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-burgundy bg-burgundy/5 border border-burgundy/15 px-2.5 py-0.5 rounded-full">
                    <AmenityIcon name={iconInput} className="w-3.5 h-3.5" />
                    <span>{selectedIconOption?.label || iconInput}</span>
                  </span>
                </div>

                {/* Search icons */}
                <div className="relative mb-2">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={14} />
                  <input
                    type="text"
                    value={iconSearch}
                    onChange={(e) => setIconSearch(e.target.value)}
                    placeholder="Search icons (e.g. wifi, pool, kitchen, safety)..."
                    className="w-full pl-8 pr-8 py-2 rounded-xl text-xs bg-stone-50 border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy"
                  />
                  {iconSearch && (
                    <button
                      type="button"
                      onClick={() => setIconSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-charcoal cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Icon Grid */}
                <div className="grid grid-cols-6 sm:grid-cols-7 gap-2 max-h-44 overflow-y-auto p-2.5 bg-stone-50/70 rounded-2xl border border-stone-200">
                  {filteredIcons.length === 0 ? (
                    <div className="col-span-full py-6 text-center text-xs text-stone-400">
                      No matching icons found for &quot;{iconSearch}&quot;.
                    </div>
                  ) : (
                    filteredIcons.map((opt) => {
                      const IconComp = opt.icon;
                      const isSelected = iconInput === opt.name;
                      return (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => setIconInput(opt.name)}
                          title={`${opt.label} (${opt.category})`}
                          className={`h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-burgundy text-white shadow-xs ring-2 ring-burgundy/30 scale-105'
                              : 'bg-white text-stone-600 border border-stone-200 hover:border-burgundy/40 hover:text-burgundy'
                          }`}
                        >
                          <IconComp size={18} />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>


              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-burgundy hover:bg-burgundy/90 shadow-[2px_2px_0_#E8A838] transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {createMutation.isPending || updateMutation.isPending ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{editingAmenity ? 'Save Changes' : 'Create Amenity'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ────────────────────────────── */}
      {deletingAmenity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-200">
          <div
            className="absolute inset-0"
            onClick={() => !deleteMutation.isPending && setDeletingAmenity(null)}
          />

          <div
            className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-stone-200 p-6 z-10 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start gap-3.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-base font-display font-bold text-charcoal leading-snug">
                  Delete Amenity?
                </h3>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                  Are you sure you want to permanently delete &quot;
                  <span className="font-semibold text-charcoal">{deletingAmenity.name}</span>
                  &quot;?
                </p>
              </div>
            </div>

            {/* If in use warning */}
            {(deletingAmenity.usageCount ?? 0) > 0 ? (
              <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertCircle size={14} className="text-rose-600" />
                  Cannot be deleted while in use
                </p>
                <p className="text-[11px] leading-relaxed">
                  This amenity is currently linked to{' '}
                  <strong>{deletingAmenity.usageCount}</strong> accommodation(s). The backend
                  will prevent deletion until hosts remove it from those listings.
                </p>
              </div>
            ) : (
              <p className="text-xs text-stone-600 mb-5 leading-relaxed">
                This amenity is not currently used by any listings and can be safely deleted.
              </p>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2.5 justify-end pt-3 border-t border-stone-100">
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setDeletingAmenity(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending || (deletingAmenity.usageCount ?? 0) > 0}
                onClick={() => deleteMutation.mutate(deletingAmenity.id)}
                className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              >
                {deleteMutation.isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Amenity</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
