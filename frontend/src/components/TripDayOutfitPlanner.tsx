import React, { useMemo, useState } from "react";

export interface SavedOutfitOption {
  id: number;
  name?: string;
  title?: string;
  image_url?: string;
}

interface TripDayOutfitPlannerProps {
  tripId: number;
  startDate: string;
  endDate: string;
  savedOutfits: SavedOutfitOption[];
  initialDayOutfits?: Record<string, number[]>;
  token?: string | null;
  apiBaseUrl?: string;
  onSaved?: (updated: Record<string, number[]>) => void;
}

export const TripDayOutfitPlanner: React.FC<TripDayOutfitPlannerProps> = ({
  tripId,
  startDate,
  endDate,
  savedOutfits,
  initialDayOutfits = {},
  token,
  apiBaseUrl = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, ""),
  onSaved,
}) => {
  const [dayOutfits, setDayOutfits] = useState<Record<string, number[]>>(initialDayOutfits);
  const [selectedByDay, setSelectedByDay] = useState<Record<string, number>>({});
  const [savingDay, setSavingDay] = useState<string | null>(null);

  const tripDays = useMemo(() => {
    const days: string[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return ["Day 1"];
    }
    const cursor = new Date(start);
    let idx = 1;
    while (cursor <= end && idx <= 60) {
      const formatted = cursor.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      days.push(`Day ${idx} (${formatted})`);
      cursor.setDate(cursor.getDate() + 1);
      idx += 1;
    }
    return days.length > 0 ? days : ["Day 1"];
  }, [startDate, endDate]);

  const persistDayOutfits = async (dayLabel: string, updated: Record<string, number[]>) => {
    setDayOutfits(updated);
    onSaved?.(updated);
    setSavingDay(dayLabel);
    try {
      await fetch(`${apiBaseUrl}/api/wardrobe/trips/${tripId}/day-outfits`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ day_outfits: updated }),
      });
    } catch (err) {
      console.error("Failed to save trip day outfits:", err);
    } finally {
      setSavingDay(null);
    }
  };

  const handleAddOutfit = (dayLabel: string) => {
    const chosenId = selectedByDay[dayLabel] || savedOutfits[0]?.id;
    if (!chosenId) return;
    const currentList = dayOutfits[dayLabel] || [];
    if (currentList.includes(chosenId)) return;
    const updated = {
      ...dayOutfits,
      [dayLabel]: [...currentList, chosenId],
    };
    void persistDayOutfits(dayLabel, updated);
  };

  const handleRemoveOutfit = (dayLabel: string, outfitId: number) => {
    const currentList = dayOutfits[dayLabel] || [];
    const updated = {
      ...dayOutfits,
      [dayLabel]: currentList.filter((id) => id !== outfitId),
    };
    void persistDayOutfits(dayLabel, updated);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
      {tripDays.map((dayLabel) => {
        const assignedIds = dayOutfits[dayLabel] || [];
        return (
          <div
            key={dayLabel}
            style={{
              border: "1px solid rgba(148, 163, 184, 0.3)",
              borderRadius: 12,
              padding: 12,
              background: "rgba(15, 23, 42, 0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <strong>{dayLabel}</strong>
              {savingDay === dayLabel && <span style={{ fontSize: 12 }}>Saving...</span>}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <select
                value={selectedByDay[dayLabel] ?? (savedOutfits[0]?.id || "")}
                onChange={(e) =>
                  setSelectedByDay((prev) => ({
                    ...prev,
                    [dayLabel]: Number(e.target.value),
                  }))
                }
                style={{ flex: 1, minWidth: 160, padding: "6px 8px", borderRadius: 8 }}
              >
                {savedOutfits.length === 0 ? (
                  <option value="">No saved outfits yet</option>
                ) : (
                  savedOutfits.map((outfit) => (
                    <option key={outfit.id} value={outfit.id}>
                      {outfit.name || outfit.title || `Outfit #${outfit.id}`}
                    </option>
                  ))
                )}
              </select>

              <button
                type="button"
                disabled={savedOutfits.length === 0}
                onClick={() => handleAddOutfit(dayLabel)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  background: "#7c3aed",
                  color: "#ffffff",
                  border: "none",
                  cursor: savedOutfits.length === 0 ? "not-allowed" : "pointer",
                }}
              >
                + Add Outfit
              </button>
            </div>

            {assignedIds.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12.5, opacity: 0.7 }}>No outfits assigned for this day.</p>
            ) : (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {assignedIds.map((id) => {
                  const match = savedOutfits.find((o) => o.id === id);
                  const label = match?.name || match?.title || `Outfit #${id}`;
                  return (
                    <span
                      key={id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "rgba(124, 58, 237, 0.14)",
                        fontSize: 12.5,
                      }}
                    >
                      {label}
                      <button
                        type="button"
                        onClick={() => handleRemoveOutfit(dayLabel, id)}
                        style={{
                          border: "none",
                          background: "transparent",
                          cursor: "pointer",
                          fontWeight: 700,
                          padding: 0,
                        }}
                        aria-label={`Remove ${label}`}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
