// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Eco2mixData } from "@/lib/eco2mix";
import EnergyOverview from "./EnergyOverview";

const MEASURED_AT = "2026-12-04T14:15:00+00:00";
const THIRTY_MINUTES_LATER = new Date("2026-12-04T14:45:00Z");

// Sources are not sorted on purpose: the component sorts them.
function makeData(measuredAt = MEASURED_AT): Eco2mixData {
  return {
    snapshot: {
      measuredAt,
      consumptionMw: 61000,
      co2GramsPerKwh: 40,
      lowCarbonPercent: 90,
      sources: [
        { key: "gaz", label: "Gaz", megawatts: 7000, percent: 10 },
        { key: "nucleaire", label: "Nucléaire", megawatts: 49000, percent: 70 },
        { key: "solaire", label: "Solaire", megawatts: 14000, percent: 20 },
      ],
    },
    series: [
      { measuredAt: "2026-12-04T13:45:00+00:00", consumptionMw: 60000 },
      { measuredAt: "2026-12-04T14:00:00+00:00", consumptionMw: 52000 },
      { measuredAt, consumptionMw: 61000 },
    ],
  };
}

function measuredAtText() {
  return screen.getByText(/Relevé du/).textContent;
}

describe("EnergyOverview", () => {
  afterEach(cleanup);

  it("shows the fallback without a chart when there is no data", () => {
    render(<EnergyOverview data={null} now={THIRTY_MINUTES_LATER} />);

    expect(screen.getByText(/ne sont pas disponibles/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "le site de RTE" })).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the measure time in Paris time in winter (UTC+1)", () => {
    render(<EnergyOverview data={makeData()} now={THIRTY_MINUTES_LATER} />);

    expect(measuredAtText()).toContain("15:15");
  });

  it("shows the measure time in Paris time in summer (UTC+2)", () => {
    const summer = "2026-07-04T14:15:00+00:00";
    render(
      <EnergyOverview data={makeData(summer)} now={new Date("2026-07-04T14:45:00Z")} />,
    );

    expect(measuredAtText()).toContain("16:15");
  });

  it("sorts the sources from the largest share to the smallest", () => {
    render(<EnergyOverview data={makeData()} now={THIRTY_MINUTES_LATER} />);
    const table = screen.getByRole("table", { name: "Production par filière" });

    const labels = within(table)
      .getAllByRole("rowheader")
      .map((cell) => cell.textContent);

    expect(labels).toEqual(["Nucléaire", "Solaire", "Gaz"]);
  });

  it("hides the bars from assistive technologies", () => {
    render(<EnergyOverview data={makeData()} now={THIRTY_MINUTES_LATER} />);
    const table = screen.getByRole("table", { name: "Production par filière" });

    const bars = table.querySelectorAll("tbody th span");

    expect(bars).toHaveLength(3);
    bars.forEach((bar) => expect(bar.getAttribute("aria-hidden")).toBe("true"));
  });

  it("shows no delay notice when the data is less than one hour old", () => {
    render(<EnergyOverview data={makeData()} now={THIRTY_MINUTES_LATER} />);

    expect(screen.queryByText(/ont du retard/)).toBeNull();
  });

  it("shows the delay notice when the data is three hours old", () => {
    render(
      <EnergyOverview data={makeData()} now={new Date("2026-12-04T17:35:00Z")} />,
    );

    expect(screen.getByText(/ont du retard/).textContent).toMatch(
      /dernier relevé il y a 3\sh\./,
    );
  });

  it("describes the chart with its min, max and last value", () => {
    render(<EnergyOverview data={makeData()} now={THIRTY_MINUTES_LATER} />);

    const label = screen.getByRole("img").getAttribute("aria-label");

    expect(label).toMatch(/Minimum : 52,0\sGW, le 4 décembre 2026 à 15:00/);
    expect(label).toMatch(/Maximum : 61,0\sGW/);
    expect(label).toMatch(/Dernière valeur : 61,0\sGW, le 4 décembre 2026 à 15:15/);
  });

  it("lists every point in the data table", () => {
    render(<EnergyOverview data={makeData()} now={THIRTY_MINUTES_LATER} />);
    const details = screen.getByText("Voir les données").closest("details");

    expect(details?.querySelectorAll("tbody tr")).toHaveLength(3);
  });
});
