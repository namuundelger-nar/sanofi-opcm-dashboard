import React, { useState, useMemo, useCallback } from 'react';
import Plot from 'react-plotly.js';
import { Card, Row, Col, Form, Table, Accordion, Alert } from 'react-bootstrap';

// ─── Constants ──────────────────────────────────────────────────────────────────
const Q_MAP = { 'Q1 2026': 0, 'Q2 2026': 1, 'Q3 2026': 2, 'Q4 2026': 3 };
const PROB_DICT = { 'Pre-clinical': 0.05, 'Phase I': 0.10, 'Phase II': 0.30, 'Phase III': 0.60 };
const STAGE_ORDER = ['Pre-clinical', 'Phase I', 'Phase II', 'Phase III'];
const STAGE_NUMERIC = { 'Pre-clinical': 0, 'Phase I': 1, 'Phase II': 2, 'Phase III': 3 };
const QUARTERS = ['Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026'];

const STAGE_COLORS = {
  'Pre-clinical': '#636EFA',
  'Phase I': '#EF553B',
  'Phase II': '#00CC96',
  'Phase III': '#AB63FA',
};

const TA_COLORS = {
  Oncology: '#636EFA',
  'Rare Diseases': '#EF553B',
  Neurology: '#00CC96',
  Vaccines: '#AB63FA',
  Immunoscience: '#FFA15A',
};

// ─── Helpers ────────────────────────────────────────────────────────────────────
function fmtCurrency(value) {
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function fmtCurrencyM(value) {
  return `$${(value / 1e6).toFixed(2)} million`;
}

// ─── Math Engine ────────────────────────────────────────────────────────────────
function computeRows(data, selectedRegions, selectedTAs, fteCost, waccPct, inflationPct) {
  const wacc = waccPct / 100;
  const inflation = inflationPct / 100;

  const filtered = data.filter(
    (r) => selectedRegions.includes(r.Region) && selectedTAs.includes(r.Therapeutic_Area)
  );

  return filtered.map((row) => {
    const period = Q_MAP[row.Quarter] ?? 0;
    const cashBurnRate = (row.Allocated_FTEs * fteCost) / 4 + row.Budget_USD_k * 1000;
    const escalatedCashBurn = cashBurnRate * Math.pow(1 + inflation, period);
    const probability = PROB_DICT[row.Stage] ?? 0;
    const probAdjustedCost = escalatedCashBurn * probability;
    const dcfImpact = probAdjustedCost / Math.pow(1 + wacc / 4, period);

    return {
      ...row,
      period,
      cashBurnRate,
      escalatedCashBurn,
      probability,
      probAdjustedCost,
      dcfImpact,
    };
  });
}

// ─── Component ──────────────────────────────────────────────────────────────────
export default function FinancialTab({ data, selectedRegions, selectedTAs }) {
  // Internal state
  const [fteCost, setFteCost] = useState(150000);
  const [waccPct, setWaccPct] = useState(8);
  const [inflationPct, setInflationPct] = useState(1.5);
  const [viewMode, setViewMode] = useState('4D');
  const [clickExplanation, setClickExplanation] = useState(null);
  const [clickHistory, setClickHistory] = useState({ stage: null, clicks: 0 });

  // ── Processed data ──────────────────────────────────────────────────────────
  const processed = useMemo(
    () => computeRows(data, selectedRegions, selectedTAs, fteCost, waccPct, inflationPct),
    [data, selectedRegions, selectedTAs, fteCost, waccPct, inflationPct]
  );

  // ── Aggregates for narrative ────────────────────────────────────────────────
  const { totalAdjBurn, totalNpv, infImpact } = useMemo(() => {
    const totalAdj = processed.reduce((s, r) => s + r.probAdjustedCost, 0);
    const totalN = processed.reduce((s, r) => s + r.dcfImpact, 0);

    // Sensitivity: recalculate with inflation + 1 pp
    const sensitivityRows = computeRows(
      data,
      selectedRegions,
      selectedTAs,
      fteCost,
      waccPct,
      inflationPct + 1
    );
    const sensNpv = sensitivityRows.reduce((s, r) => s + r.dcfImpact, 0);
    return { totalAdjBurn: totalAdj, totalNpv: totalN, infImpact: Math.abs(sensNpv - totalN) };
  }, [processed, data, selectedRegions, selectedTAs, fteCost, waccPct, inflationPct]);

  // ── Table aggregation by Therapeutic Area ───────────────────────────────────
  const tableData = useMemo(() => {
    const groups = {};
    processed.forEach((r) => {
      if (!groups[r.Therapeutic_Area]) {
        groups[r.Therapeutic_Area] = { cashBurn: 0, npv: 0 };
      }
      groups[r.Therapeutic_Area].cashBurn += r.escalatedCashBurn;
      groups[r.Therapeutic_Area].npv += r.dcfImpact;
    });
    return Object.entries(groups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([ta, vals]) => ({ ta, ...vals }));
  }, [processed]);

  // ── Click handler (educational insight) ─────────────────────────────────────
  const handleChartClick = useCallback(
    (eventData) => {
      if (!eventData || !eventData.points || eventData.points.length === 0) return;

      const point = eventData.points[0];
      // Determine stage from the point
      let stage;
      if (viewMode === '2D') {
        stage = point.x; // box-plot x is Stage name
      } else {
        // 3D / 4D: x is numeric, map back
        const numericX = point.x;
        stage = STAGE_ORDER[numericX] ?? point.data?.name ?? 'Unknown';
      }

      const dcf = point.y !== undefined && viewMode === '2D' ? point.y : point.z ?? 0;

      setClickHistory((prev) => {
        const newClicks = prev.stage === stage ? prev.clicks + 1 : 1;
        const isDouble = newClicks >= 2;

        if (isDouble) {
          // ── Double-click: Advanced Glossary ─────────────────────────────
          setClickExplanation(
            <Card className="border-warning mt-3">
              <Card.Header className="bg-warning text-dark fw-bold">
                📚 Advanced Glossary — {stage}
              </Card.Header>
              <Card.Body>
                <Accordion defaultActiveKey="0">
                  <Accordion.Item eventKey="0">
                    <Accordion.Header>FTE (Full-Time Equivalent)</Accordion.Header>
                    <Accordion.Body>
                      A standardised measure equating one person working full-time for a year. Partial
                      allocations (e.g., 0.5 FTE) indicate shared headcount across programmes.
                    </Accordion.Body>
                  </Accordion.Item>
                  <Accordion.Item eventKey="1">
                    <Accordion.Header>Blended Cost Assumption</Accordion.Header>
                    <Accordion.Body>
                      A weighted-average cost per FTE that accounts for varying labour grades, benefits,
                      and geographic cost-of-living differences across the organisation.
                    </Accordion.Body>
                  </Accordion.Item>
                  <Accordion.Item eventKey="2">
                    <Accordion.Header>Hurdle Rate Deficit</Accordion.Header>
                    <Accordion.Body>
                      The gap between a project's internal rate of return (IRR) and the firm's minimum
                      required return (WACC). A negative deficit means the project destroys shareholder
                      value on a risk-adjusted basis.
                    </Accordion.Body>
                  </Accordion.Item>
                  <Accordion.Item eventKey="3">
                    <Accordion.Header>Probability-Adjusted Escalation</Accordion.Header>
                    <Accordion.Body>
                      The process of weighting future cash flows by the clinical-stage probability of
                      success <em>and</em> inflating them for expected cost increases, producing a
                      risk-weighted, time-adjusted liability figure.
                    </Accordion.Body>
                  </Accordion.Item>
                </Accordion>
              </Card.Body>
            </Card>
          );
          return { stage, clicks: 0 }; // reset
        }

        // ── Single-click: 3-tier accordion ──────────────────────────────
        const prob = PROB_DICT[stage] ?? 0;
        setClickExplanation(
          <Card className="border-info mt-3">
            <Card.Header className="bg-info text-white fw-bold">
              🎯 Educational Insight — {stage}
            </Card.Header>
            <Card.Body>
              <Accordion defaultActiveKey="0">
                <Accordion.Item eventKey="0">
                  <Accordion.Header>🏛️ Board View</Accordion.Header>
                  <Accordion.Body>
                    This selected project carries an expected NPV liability of{' '}
                    <strong>{fmtCurrency(dcf)}</strong> today.
                  </Accordion.Body>
                </Accordion.Item>
                <Accordion.Item eventKey="1">
                  <Accordion.Header>📊 Analyst View</Accordion.Header>
                  <Accordion.Body>
                    <ul className="mb-0">
                      <li>
                        <strong>WACC Applied:</strong> {waccPct}% (quarterly-adjusted)
                      </li>
                      <li>
                        <strong>DCF Value:</strong> {fmtCurrency(dcf)}
                      </li>
                      <li>
                        <strong>Risk Logic:</strong> {stage} projects carry a{' '}
                        {(prob * 100).toFixed(0)}% probability of success weight, meaning{' '}
                        {((1 - prob) * 100).toFixed(0)}% of the raw cash burn is excluded from the
                        probability-adjusted figure.
                      </li>
                    </ul>
                  </Accordion.Body>
                </Accordion.Item>
                <Accordion.Item eventKey="2">
                  <Accordion.Header>🎓 Beginner View</Accordion.Header>
                  <Accordion.Body>
                    <p>
                      Think of <strong>WACC</strong> like the interest rate on a credit card — it's
                      the minimum return the company must earn to justify spending money on a project.
                    </p>
                    <p className="mb-0">
                      <strong>NPV</strong> is like a time-machine for money. It converts future
                      dollars into today's dollars so you can compare apples to apples. A large
                      negative NPV means the project is expensive in today's terms.
                    </p>
                  </Accordion.Body>
                </Accordion.Item>
              </Accordion>
              <Alert variant="secondary" className="mt-3 mb-0 small">
                💡 <strong>Tip:</strong> Double-click the same stage to open the Advanced Glossary.
              </Alert>
            </Card.Body>
          </Card>
        );
        return { stage, clicks: newClicks };
      });
    },
    [viewMode, waccPct]
  );

  // ── Plotly Traces ───────────────────────────────────────────────────────────
  const { plotData, plotLayout, plotFrames } = useMemo(() => {
    const layout = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: { family: 'Inter, system-ui, sans-serif', color: '#333' },
      margin: { t: 50, r: 30, b: 60, l: 70 },
      height: 520,
    };

    // ── 2D: Box Plot ──────────────────────────────────────────────────────
    if (viewMode === '2D') {
      const traces = STAGE_ORDER.map((stage) => {
        const stageRows = processed.filter((r) => r.Stage === stage);
        return {
          type: 'box',
          name: stage,
          x: stageRows.map(() => stage),
          y: stageRows.map((r) => r.dcfImpact),
          marker: { color: STAGE_COLORS[stage] },
          boxpoints: 'outliers',
        };
      });
      return {
        plotData: traces,
        plotLayout: {
          ...layout,
          title: { text: 'DCF Impact Distribution by Clinical Stage', font: { size: 16 } },
          xaxis: { title: 'Clinical Stage' },
          yaxis: { title: 'DCF Impact ($)', tickformat: ',.0f' },
          showlegend: true,
          boxmode: 'group',
        },
        plotFrames: undefined,
      };
    }

    // ── 3D: Scatter3D ─────────────────────────────────────────────────────
    if (viewMode === '3D') {
      const taGroups = {};
      processed.forEach((r) => {
        if (!taGroups[r.Therapeutic_Area]) taGroups[r.Therapeutic_Area] = [];
        taGroups[r.Therapeutic_Area].push(r);
      });

      const traces = Object.entries(taGroups).map(([ta, rows]) => ({
        type: 'scatter3d',
        mode: 'markers',
        name: ta,
        x: rows.map((r) => STAGE_NUMERIC[r.Stage]),
        y: rows.map((r) => r.Allocated_FTEs),
        z: rows.map((r) => r.dcfImpact),
        text: rows.map(
          (r) =>
            `${r.Project_ID}<br>Stage: ${r.Stage}<br>FTEs: ${r.Allocated_FTEs}<br>Budget: $${r.Budget_USD_k.toFixed(0)}k`
        ),
        hoverinfo: 'text',
        marker: {
          size: rows.map((r) => Math.max(3, Math.min(18, r.Budget_USD_k / 500))),
          color: TA_COLORS[ta] || '#888',
          opacity: 0.8,
        },
      }));

      return {
        plotData: traces,
        plotLayout: {
          ...layout,
          title: { text: '3D: Stage × FTEs × DCF Impact', font: { size: 16 } },
          scene: {
            xaxis: {
              title: 'Stage',
              tickvals: [0, 1, 2, 3],
              ticktext: STAGE_ORDER,
            },
            yaxis: { title: 'Allocated FTEs' },
            zaxis: { title: 'DCF Impact ($)', tickformat: ',.0f' },
          },
          showlegend: true,
        },
        plotFrames: undefined,
      };
    }

    // ── 4D: Animated 3D Scatter ───────────────────────────────────────────
    // Base frame = first quarter
    const firstQ = QUARTERS[0];
    const baseRows = processed.filter((r) => r.Quarter === firstQ);
    const taGroups4D = {};
    baseRows.forEach((r) => {
      if (!taGroups4D[r.Therapeutic_Area]) taGroups4D[r.Therapeutic_Area] = [];
      taGroups4D[r.Therapeutic_Area].push(r);
    });

    const baseTraces = Object.entries(taGroups4D).map(([ta, rows]) => ({
      type: 'scatter3d',
      mode: 'markers',
      name: ta,
      x: rows.map((r) => STAGE_NUMERIC[r.Stage]),
      y: rows.map((r) => r.Allocated_FTEs),
      z: rows.map((r) => r.dcfImpact),
      text: rows.map(
        (r) =>
          `${r.Project_ID}<br>${r.Quarter}<br>Stage: ${r.Stage}<br>DCF: ${fmtCurrency(r.dcfImpact)}`
      ),
      hoverinfo: 'text',
      marker: {
        size: rows.map((r) => Math.max(3, Math.min(18, r.Budget_USD_k / 500))),
        color: TA_COLORS[ta] || '#888',
        opacity: 0.8,
      },
    }));

    // Build ordered TA list for consistent trace ordering across frames
    const allTAs = [...new Set(processed.map((r) => r.Therapeutic_Area))].sort();

    const frames = QUARTERS.map((q) => {
      const qRows = processed.filter((r) => r.Quarter === q);
      const qGroups = {};
      allTAs.forEach((ta) => (qGroups[ta] = []));
      qRows.forEach((r) => {
        if (!qGroups[r.Therapeutic_Area]) qGroups[r.Therapeutic_Area] = [];
        qGroups[r.Therapeutic_Area].push(r);
      });

      return {
        name: q,
        data: allTAs.map((ta) => {
          const rows = qGroups[ta] || [];
          return {
            x: rows.map((r) => STAGE_NUMERIC[r.Stage]),
            y: rows.map((r) => r.Allocated_FTEs),
            z: rows.map((r) => r.dcfImpact),
            text: rows.map(
              (r) =>
                `${r.Project_ID}<br>${r.Quarter}<br>Stage: ${r.Stage}<br>DCF: ${fmtCurrency(r.dcfImpact)}`
            ),
            marker: {
              size: rows.map((r) => Math.max(3, Math.min(18, r.Budget_USD_k / 500))),
              color: TA_COLORS[ta] || '#888',
              opacity: 0.8,
            },
          };
        }),
      };
    });

    // Rebuild base traces aligned to allTAs for frame consistency
    const alignedBaseTraces = allTAs.map((ta) => {
      const rows = baseRows.filter((r) => r.Therapeutic_Area === ta);
      return {
        type: 'scatter3d',
        mode: 'markers',
        name: ta,
        x: rows.map((r) => STAGE_NUMERIC[r.Stage]),
        y: rows.map((r) => r.Allocated_FTEs),
        z: rows.map((r) => r.dcfImpact),
        text: rows.map(
          (r) =>
            `${r.Project_ID}<br>${r.Quarter}<br>Stage: ${r.Stage}<br>DCF: ${fmtCurrency(r.dcfImpact)}`
        ),
        hoverinfo: 'text',
        marker: {
          size: rows.map((r) => Math.max(3, Math.min(18, r.Budget_USD_k / 500))),
          color: TA_COLORS[ta] || '#888',
          opacity: 0.8,
        },
      };
    });

    return {
      plotData: alignedBaseTraces,
      plotLayout: {
        ...layout,
        title: { text: '4D: Stage × FTEs × DCF Impact (Animated by Quarter)', font: { size: 16 } },
        scene: {
          xaxis: { title: 'Stage', tickvals: [0, 1, 2, 3], ticktext: STAGE_ORDER },
          yaxis: { title: 'Allocated FTEs' },
          zaxis: { title: 'DCF Impact ($)', tickformat: ',.0f' },
        },
        showlegend: true,
        updatemenus: [
          {
            type: 'buttons',
            showactive: false,
            x: 0.05,
            y: 0,
            xanchor: 'right',
            yanchor: 'top',
            pad: { t: 60, r: 20 },
            buttons: [
              {
                label: '▶ Play',
                method: 'animate',
                args: [
                  null,
                  {
                    fromcurrent: true,
                    frame: { duration: 1200, redraw: true },
                    transition: { duration: 600 },
                  },
                ],
              },
              {
                label: '⏸ Pause',
                method: 'animate',
                args: [[null], { mode: 'immediate', frame: { duration: 0, redraw: false } }],
              },
            ],
          },
        ],
        sliders: [
          {
            active: 0,
            pad: { t: 50 },
            steps: QUARTERS.map((q, i) => ({
              label: q,
              method: 'animate',
              args: [[q], { mode: 'immediate', frame: { duration: 600, redraw: true }, transition: { duration: 300 } }],
            })),
            currentvalue: { prefix: 'Quarter: ', font: { size: 14 } },
          },
        ],
      },
      plotFrames: frames,
    };
  }, [processed, viewMode]);

  // ────────────────────────────────────────────────────────────────────────────
  // Render
  // ────────────────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* ── Slider Controls ──────────────────────────────────────────────── */}
      <Card className="mb-4 shadow-sm">
        <Card.Header className="bg-primary text-white fw-bold">
          ⚙️ Corporate Finance Assumptions
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  Blended FTE Cost: {fmtCurrency(fteCost)}
                </Form.Label>
                <input
                  type="range"
                  className="form-range"
                  min={80000}
                  max={300000}
                  step={10000}
                  value={fteCost}
                  onChange={(e) => setFteCost(Number(e.target.value))}
                />
                <div className="d-flex justify-content-between text-muted small">
                  <span>$80k</span>
                  <span>$300k</span>
                </div>
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  Corporate WACC: {waccPct.toFixed(1)}%
                </Form.Label>
                <input
                  type="range"
                  className="form-range"
                  min={2}
                  max={15}
                  step={0.5}
                  value={waccPct}
                  onChange={(e) => setWaccPct(Number(e.target.value))}
                />
                <div className="d-flex justify-content-between text-muted small">
                  <span>2%</span>
                  <span>15%</span>
                </div>
              </Form.Group>
            </Col>

            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label className="fw-semibold">
                  Quarterly Inflation: {inflationPct.toFixed(1)}%
                </Form.Label>
                <input
                  type="range"
                  className="form-range"
                  min={0}
                  max={5}
                  step={0.5}
                  value={inflationPct}
                  onChange={(e) => setInflationPct(Number(e.target.value))}
                />
                <div className="d-flex justify-content-between text-muted small">
                  <span>0%</span>
                  <span>5%</span>
                </div>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* ── Executive CFA Narrative ──────────────────────────────────────── */}
      <Alert variant="dark" className="mb-4 shadow-sm">
        <Alert.Heading className="h6 fw-bold">📋 Executive CFA Narrative</Alert.Heading>
        <p className="mb-0">
          Assuming a blended FTE cost of <strong>{fmtCurrency(fteCost)}</strong> and a Corporate
          WACC of <strong>{waccPct.toFixed(1)}%</strong>, the total probability-adjusted cash burn
          for 2026 is forecasted at <strong>{fmtCurrencyM(totalAdjBurn)}</strong>. This represents a
          cumulative NPV resource liability of <strong>{fmtCurrencyM(totalNpv)}</strong>. A 1%
          macro increase in the quarterly inflation factor will accelerate the firm's hurdle rate
          deficit by approximately <strong>{fmtCurrency(infImpact)}</strong> this year alone.
        </p>
      </Alert>

      {/* ── View Mode Toggle + Chart ─────────────────────────────────────── */}
      <Card className="mb-4 shadow-sm">
        <Card.Header className="bg-dark text-white d-flex align-items-center justify-content-between">
          <span className="fw-bold">📈 DCF Visualisation</span>
          <div className="btn-group" role="group">
            {['2D', '3D', '4D'].map((mode) => (
              <button
                key={mode}
                type="button"
                className={`btn btn-sm ${viewMode === mode ? 'btn-light fw-bold' : 'btn-outline-light'}`}
                onClick={() => setViewMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <Plot
            data={plotData}
            layout={{ ...plotLayout, autosize: true }}
            frames={plotFrames}
            config={{ responsive: true, displayModeBar: true }}
            useResizeHandler
            style={{ width: '100%', height: '520px' }}
            onClick={handleChartClick}
          />
        </Card.Body>
      </Card>

      {/* ── Click Explanation Panel ───────────────────────────────────────── */}
      {clickExplanation && (
        <Row className="mb-4">
          <Col>{clickExplanation}</Col>
        </Row>
      )}

      {/* ── Summary Data Table ───────────────────────────────────────────── */}
      <Card className="mb-4 shadow-sm">
        <Card.Header className="bg-secondary text-white fw-bold">
          📊 2026 Financial Summary by Therapeutic Area
        </Card.Header>
        <Card.Body className="p-0">
          <Table striped bordered hover responsive className="mb-0">
            <thead className="table-dark">
              <tr>
                <th>Therapeutic Area</th>
                <th className="text-end">Total 2026 Cash Burn</th>
                <th className="text-end">Total 2026 NPV Liability</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row) => (
                <tr key={row.ta}>
                  <td>{row.ta}</td>
                  <td className="text-end">{fmtCurrency(row.cashBurn)}</td>
                  <td className="text-end">{fmtCurrency(row.npv)}</td>
                </tr>
              ))}
              {tableData.length === 0 && (
                <tr>
                  <td colSpan={3} className="text-center text-muted py-3">
                    No data matches current filters.
                  </td>
                </tr>
              )}
            </tbody>
            {tableData.length > 0 && (
              <tfoot className="table-secondary fw-bold">
                <tr>
                  <td>Total</td>
                  <td className="text-end">
                    {fmtCurrency(tableData.reduce((s, r) => s + r.cashBurn, 0))}
                  </td>
                  <td className="text-end">
                    {fmtCurrency(tableData.reduce((s, r) => s + r.npv, 0))}
                  </td>
                </tr>
              </tfoot>
            )}
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
}
