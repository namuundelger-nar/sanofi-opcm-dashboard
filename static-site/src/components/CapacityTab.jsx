import React, { useMemo, useState } from 'react';
import { Card, Row, Col, Alert } from 'react-bootstrap';
import Plot from 'react-plotly.js';

/**
 * Tab 1 – Capacity Management
 *
 * Props:
 *   data             – full dataset (array of objects)
 *   selectedRegions  – currently selected Region values
 *   selectedTAs      – currently selected Therapeutic_Area values
 */
export default function CapacityTab({ data, selectedRegions, selectedTAs }) {
  const [insight, setInsight] = useState(null);

  /* ------------------------------------------------------------------ */
  /*  1. Filter to Q4 2026 + selected Regions & TAs                     */
  /* ------------------------------------------------------------------ */
  const filtered = useMemo(() => {
    if (!data || !data.length) return [];
    return data.filter(
      (d) =>
        selectedRegions.includes(d.Region) &&
        selectedTAs.includes(d.Therapeutic_Area) &&
        d.Quarter === 'Q4 2026'
    );
  }, [data, selectedRegions, selectedTAs]);

  /* ------------------------------------------------------------------ */
  /*  2. KPI calculations                                               */
  /* ------------------------------------------------------------------ */
  const numProjects = filtered.length;

  const totalFteVariance = useMemo(
    () => filtered.reduce((sum, d) => sum + (Number(d.FTE_Variance) || 0), 0),
    [filtered]
  );

  const totalBudgetM = useMemo(() => {
    const raw = filtered.reduce(
      (sum, d) => sum + (Number(d.Budget_USD_k) || 0),
      0
    );
    return (raw / 1000).toFixed(2);
  }, [filtered]);

  /* ------------------------------------------------------------------ */
  /*  3. Group by Therapeutic_Area → sum FTE_Variance, sort ascending   */
  /* ------------------------------------------------------------------ */
  const { taNames, taVariances, barColors } = useMemo(() => {
    const map = {};
    filtered.forEach((d) => {
      const ta = d.Therapeutic_Area;
      map[ta] = (map[ta] || 0) + (Number(d.FTE_Variance) || 0);
    });

    const sorted = Object.entries(map).sort((a, b) => a[1] - b[1]);
    const names = sorted.map((e) => e[0]);
    const values = sorted.map((e) => e[1]);

    // Normalise values to [0,1] for the RdBu colorscale
    const min = Math.min(...values, 0);
    const max = Math.max(...values, 0);
    const range = max - min || 1;
    const colors = values.map((v) => (v - min) / range);

    return { taNames: names, taVariances: values, barColors: colors };
  }, [filtered]);

  /* ------------------------------------------------------------------ */
  /*  4. Bar click handler                                              */
  /* ------------------------------------------------------------------ */
  const handleBarClick = (event) => {
    const point = event.points[0];
    if (!point) return;
    const taName = point.y;
    const variance = point.x;
    const direction = variance < 0 ? 'shortage' : 'surplus';
    const variant = variance < 0 ? 'danger' : 'success';

    setInsight({
      message: `Insight: You clicked on ${taName}. It has a ${direction} of ${Math.abs(
        variance
      ).toFixed(1)} FTEs.`,
      variant,
    });
  };

  /* ------------------------------------------------------------------ */
  /*  Render                                                            */
  /* ------------------------------------------------------------------ */
  return (
    <div>
      {/* ---- KPI Cards ---- */}
      <Row className="mb-4 g-3">
        {/* Active Projects */}
        <Col md={4}>
          <Card bg="info" text="white" className="text-center h-100">
            <Card.Body>
              <Card.Title>Active Projects</Card.Title>
              <h2>{numProjects}</h2>
            </Card.Body>
          </Card>
        </Col>

        {/* Total FTE Variance */}
        <Col md={4}>
          <Card
            bg={totalFteVariance < 0 ? 'danger' : 'success'}
            text="white"
            className="text-center h-100"
          >
            <Card.Body>
              <Card.Title>Total FTE Variance</Card.Title>
              <h2>{totalFteVariance.toFixed(1)}</h2>
            </Card.Body>
          </Card>
        </Col>

        {/* Total Budget */}
        <Col md={4}>
          <Card bg="success" text="white" className="text-center h-100">
            <Card.Body>
              <Card.Title>Total Budget (USD M)</Card.Title>
              <h2>${totalBudgetM} M</h2>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* ---- Click Insight Alert ---- */}
      {insight && (
        <Alert
          variant={insight.variant}
          dismissible
          onClose={() => setInsight(null)}
        >
          {insight.message}
        </Alert>
      )}

      {/* ---- Horizontal Bar Chart ---- */}
      <Card className="mb-3">
        <Card.Body>
          <Plot
            data={[
              {
                type: 'bar',
                orientation: 'h',
                x: taVariances,
                y: taNames,
                marker: {
                  color: barColors,
                  colorscale: 'RdBu',
                  cmin: 0,
                  cmax: 1,
                },
                hovertemplate:
                  '<b>%{y}</b><br>FTE Variance: %{x:.1f}<extra></extra>',
              },
            ]}
            layout={{
              title: 'Net Capacity (FTE) Variance by Therapeutic Area (Q4 2026)',
              xaxis: { title: 'FTE Variance' },
              yaxis: { automargin: true },
              margin: { l: 180, r: 30, t: 50, b: 50 },
              height: Math.max(350, taNames.length * 35 + 100),
            }}
            config={{ responsive: true }}
            useResizeHandler
            style={{ width: '100%' }}
            onClick={handleBarClick}
          />
        </Card.Body>
      </Card>
    </div>
  );
}
