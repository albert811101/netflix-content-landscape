import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

import titlesOverTime from "./data/titles_over_time.json";
import genreOverall from "./data/genre_overall.json";
import countryOverall from "./data/country_overall.json";
import countryGenre from "./data/country_genre.json";
import genreByType from "./data/genre_by_type.json";

export default function App() {
  const GRID = "#3A3A3A";
  const LINE = "#8AB4F8";
  const BAR_GENRE = "#5FA8D3";
  const BAR_COUNTRY = "#7FB069";

  const MIN_YEAR = 2002;
  const MAX_YEAR = 2020; // ✅ remove 2021 (incomplete)

  const [typeFilter, setTypeFilter] = useState("All"); // All | Movie | TV Show
  const [countryFilter, setCountryFilter] = useState("United States"); // default US

  const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString() : n);

  // --- compact tooltip ---
  const tooltipProps = {
    cursor: false,
    contentStyle: {
      background: "rgba(20, 20, 20, 0.92)",
      border: "1px solid #333",
      borderRadius: 10,
      padding: "8px 10px",
      fontSize: 12,
      color: "#EAEAEA",
      boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
    },
    labelStyle: { color: "#CFCFCF", marginBottom: 6 },
    itemStyle: { color: "#EAEAEA", padding: 0 },
    wrapperStyle: { outline: "none" },
  };

  // --- helper: shorten long y labels but keep tooltip full ---
  const ellipsis = (s, n = 22) => {
    if (!s) return "";
    const t = String(s).trim();
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  };

  // ---------- 1) Trend data (keep your old chart behavior, only remove 2021) ----------
  const lineData = useMemo(() => {
    const mapped =
      typeFilter === "All"
        ? titlesOverTime.map((d) => ({ year: d.release_year, titles: d.All }))
        : titlesOverTime.map((d) => ({ year: d.release_year, titles: d[typeFilter] ?? 0 }));

    return mapped.filter((d) => (d.year ?? 0) >= MIN_YEAR && (d.year ?? 0) <= MAX_YEAR);
  }, [typeFilter]);

  // fixed ticks every 2 years (prevents weird 2010/2011/2012 clustering)
  const yearTicks = useMemo(() => {
    const ticks = [];
    for (let y = MIN_YEAR; y <= MAX_YEAR; y += 2) ticks.push(y);
    return ticks;
  }, []);

  // ---------- 2) Top genres ----------
  const topGenres = useMemo(() => {
    const raw =
      typeFilter === "All"
        ? genreOverall
        : genreByType.filter((d) => d.type === typeFilter);

    return raw
      .filter((d) => d && d.genre && d.genre.trim() !== "")
      .slice(0, 12);
  }, [typeFilter]);

  // ---------- 3) Countries dropdown (top 20, no All) ----------
  const topCountries = useMemo(() => {
    return countryOverall
      .filter((d) => d && d.country && d.country.trim() !== "")
      .slice(0, 20)
      .map((d) => d.country.trim());
  }, []);

  const effectiveCountry = useMemo(() => {
    if (topCountries.includes(countryFilter)) return countryFilter;
    return topCountries[0] ?? countryFilter;
  }, [topCountries, countryFilter]);

  // ---------- 4) Country drilldown ----------
  const topGenresByCountry = useMemo(() => {
    return countryGenre
      .filter(
        (d) =>
          d &&
          d.country &&
          d.country.trim() === effectiveCountry &&
          d.genre &&
          d.genre.trim() !== ""
      )
      .slice(0, 12);
  }, [effectiveCountry]);

  // ✅ key fix for the “huge blank left + tiny bars” issue:
  // keep margins small; use a moderate YAxis width; shorten labels with ellipsis.
  const barMargins = { left: 24, right: 24, top: 8, bottom: 8 };
  const yAxisWidth = 170;

  return (
    <div style={{ fontFamily: "system-ui", padding: 24, maxWidth: 1000, margin: "0 auto" }}>
      <header style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Netflix Content Landscape Explorer</h1>
        <p style={{ marginTop: 8, opacity: 0.8 }}>
          A lightweight interactive view of catalog growth trends
        </p>
      </header>

      {/* Top controls */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ opacity: 0.85 }}>Type</span>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="Movie">Movie</option>
            <option value="TV Show">TV Show</option>
          </select>
        </label>

        <span style={{ fontSize: 12, opacity: 0.65 }}>
          Showing {MIN_YEAR}–{MAX_YEAR}
        </span>
      </div>

      {/* 1) Release Trend */}
      <section style={{ border: "1px solid #222", borderRadius: 12, padding: 16 }}>
        <h2 style={{ marginTop: 0 }}>Release Trend Over Time</h2>
        <p style={{ marginTop: 6, opacity: 0.8 }}>
          What this shows: how the number of titles changes by year for the selected content type.
        </p>

        <div style={{ width: "100%", height: 320 }}>
          <ResponsiveContainer>
            <LineChart data={lineData}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
              <XAxis dataKey="year" ticks={yearTicks} />
              <YAxis tickFormatter={fmt} />
              <Tooltip
                {...tooltipProps}
                formatter={(value) => [fmt(value), "Titles"]}
                labelFormatter={(label) => `Year: ${label}`}
              />
              <Line type="monotone" dataKey="titles" stroke={LINE} dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2) Top Genres */}
      <section style={{ border: "1px solid #222", borderRadius: 12, padding: 16, marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>
          Top Genres{" "}
          <span style={{ fontSize: 14, opacity: 0.75 }}>
            ({typeFilter === "All" ? "All titles" : typeFilter})
          </span>
        </h2>
        <p style={{ marginTop: 6, opacity: 0.8 }}>
          What this shows: the most common genres across the catalog.
        </p>

        <div style={{ width: "100%", height: 380 }}>
          <ResponsiveContainer>
            <BarChart data={topGenres} layout="vertical" margin={barMargins}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={fmt} />
              <YAxis
                type="category"
                dataKey="genre"
                width={yAxisWidth}
                tick={{ fill: "#BDBDBD" }}
                tickFormatter={(v) => ellipsis(v, 26)}
              />
              <Tooltip
                {...tooltipProps}
                formatter={(value) => [fmt(value), "Titles"]}
                labelFormatter={(label) => `Genre: ${label}`}
              />
              <Bar dataKey="titles" fill={BAR_GENRE} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 3) Country Drilldown */}
      <section style={{ border: "1px solid #222", borderRadius: 12, padding: 16, marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <h2 style={{ marginTop: 0, marginBottom: 0 }}>Country Drilldown</h2>

          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ opacity: 0.85 }}>Country</span>
            <select value={effectiveCountry} onChange={(e) => setCountryFilter(e.target.value)}>
              {topCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p style={{ marginTop: 10, opacity: 0.8 }}>
          What this shows: the most common genres for the selected country.
        </p>

        <div style={{ width: "100%", height: 380 }}>
          <ResponsiveContainer>
            <BarChart data={topGenresByCountry} layout="vertical" margin={barMargins}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={fmt} />
              <YAxis
                type="category"
                dataKey="genre"
                width={yAxisWidth}
                tick={{ fill: "#BDBDBD" }}
                tickFormatter={(v) => ellipsis(v, 26)}
              />
              <Tooltip
                {...tooltipProps}
                formatter={(value) => [fmt(value), "Titles"]}
                labelFormatter={(label) => `Genre: ${label}`}
              />
              <Bar dataKey="titles" fill={BAR_COUNTRY} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}