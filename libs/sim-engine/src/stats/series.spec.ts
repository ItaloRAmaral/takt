import {
  addWipArea,
  createSeries,
  recordSeriesExit,
  summarizeSeries,
} from './series.js';

describe('series', () => {
  it('cuts the shift into slices of 60 s, the last one shorter', () => {
    const series = createSeries(0, 150);

    const slices = summarizeSeries(series);

    expect(slices).toEqual([
      {
        startSec: 0,
        endSec: 60,
        exitCount: 0,
        wipAverage: 0,
        leadTimeAverageSec: null,
      },
      {
        startSec: 60,
        endSec: 120,
        exitCount: 0,
        wipAverage: 0,
        leadTimeAverageSec: null,
      },
      {
        startSec: 120,
        endSec: 150,
        exitCount: 0,
        wipAverage: 0,
        leadTimeAverageSec: null,
      },
    ]);
  });

  it('splits a WIP area across the slices it spans, each averaged over its own length', () => {
    const series = createSeries(0, 150);
    addWipArea(series, 30, 135, 2);

    const slices = summarizeSeries(series);

    expect(slices).toMatchObject([
      { wipAverage: 1 },
      { wipAverage: 2 },
      { wipAverage: 1 },
    ]);
  });

  it('an exit belongs to the slice whose start it is at or after, and its lead time averages there', () => {
    const series = createSeries(0, 150);
    recordSeriesExit(series, 60, 50);
    recordSeriesExit(series, 110, 90);

    const slices = summarizeSeries(series);

    expect(slices[1]).toMatchObject({ exitCount: 2, leadTimeAverageSec: 70 });
  });

  it('createSeries starts its slices at the start of the run', () => {
    const series = createSeries(1800, 1950);

    const slices = summarizeSeries(series);

    expect(slices).toMatchObject([
      { startSec: 1800, endSec: 1860 },
      { startSec: 1860, endSec: 1920 },
      { startSec: 1920, endSec: 1950 },
    ]);
  });

  it('addWipArea starts the area at the first slice when the WIP comes from before it', () => {
    const series = createSeries(1800, 1920);
    addWipArea(series, 1750, 1830, 2);

    const slices = summarizeSeries(series);

    expect(slices).toMatchObject([{ wipAverage: 1 }, { wipAverage: 0 }]);
  });

  it('recordSeriesExit finds the slice from the start of the run', () => {
    const series = createSeries(1800, 1920);
    recordSeriesExit(series, 1865, 40);

    const slices = summarizeSeries(series);

    expect(slices).toMatchObject([{ exitCount: 0 }, { exitCount: 1 }]);
  });
});
