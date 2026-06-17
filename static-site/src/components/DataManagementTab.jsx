import React, { useState, useRef } from 'react';
import { Card, Row, Col, Form, Button, Alert } from 'react-bootstrap';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import generateSyntheticData from '../data/generateSyntheticData';

const REQUIRED_COLUMNS = [
  'Project_ID',
  'Therapeutic_Area',
  'Region',
  'Stage',
  'Quarter',
  'Required_FTEs',
  'Allocated_FTEs',
  'Budget_USD_k',
];

/**
 * Tab 3 – Data Management
 *
 * Props:
 *   onDataLoaded(dataArray, statusLabel, statusVariant)
 */
export default function DataManagementTab({ onDataLoaded }) {
  const [projectCount, setProjectCount] = useState(500);
  const [status, setStatus] = useState(null); // { message, variant }
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  /* ------------------------------------------------------------------ */
  /*  Validation & post-processing                                       */
  /* ------------------------------------------------------------------ */
  const validateAndProcess = (rows, fileName) => {
    if (!rows || rows.length === 0) {
      setStatus({ message: 'File is empty or could not be parsed.', variant: 'danger' });
      return;
    }

    const columns = Object.keys(rows[0]);
    const missing = REQUIRED_COLUMNS.filter((c) => !columns.includes(c));

    if (missing.length > 0) {
      setStatus({
        message: `Missing required columns: ${missing.join(', ')}`,
        variant: 'danger',
      });
      return;
    }

    // Compute FTE_Variance if absent
    if (!columns.includes('FTE_Variance')) {
      rows.forEach((r) => {
        r.FTE_Variance =
          (Number(r.Allocated_FTEs) || 0) - (Number(r.Required_FTEs) || 0);
      });
    }

    // Coerce numeric fields
    rows.forEach((r) => {
      r.Required_FTEs = Number(r.Required_FTEs) || 0;
      r.Allocated_FTEs = Number(r.Allocated_FTEs) || 0;
      r.FTE_Variance = Number(r.FTE_Variance) || 0;
      r.Budget_USD_k = Number(r.Budget_USD_k) || 0;
    });

    onDataLoaded(rows, 'Custom Dataset Active', 'warning');
    setStatus({
      message: `Successfully loaded ${rows.length} rows from "${fileName}".`,
      variant: 'success',
    });
  };

  /* ------------------------------------------------------------------ */
  /*  File parsing                                                       */
  /* ------------------------------------------------------------------ */
  const handleFile = (file) => {
    if (!file) return;
    const name = file.name.toLowerCase();

    if (name.endsWith('.csv')) {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => validateAndProcess(results.data, file.name),
        error: () =>
          setStatus({ message: 'Failed to parse CSV file.', variant: 'danger' }),
      });
    } else if (name.endsWith('.xls') || name.endsWith('.xlsx')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array' });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(sheet);
          validateAndProcess(rows, file.name);
        } catch {
          setStatus({ message: 'Failed to parse Excel file.', variant: 'danger' });
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setStatus({
        message: 'Unsupported file type. Please upload a .csv, .xls, or .xlsx file.',
        variant: 'danger',
      });
    }
  };

  /* ------------------------------------------------------------------ */
  /*  Drag-and-drop handlers                                             */
  /* ------------------------------------------------------------------ */
  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  /* ------------------------------------------------------------------ */
  /*  Synthetic data generation                                          */
  /* ------------------------------------------------------------------ */
  const handleGenerate = () => {
    const result = generateSyntheticData(projectCount);
    onDataLoaded(result, 'Synthetic Data Active', 'primary');
    setStatus({
      message: `Generated ${result.length} synthetic project records.`,
      variant: 'success',
    });
  };

  /* ------------------------------------------------------------------ */
  /*  Render                                                             */
  /* ------------------------------------------------------------------ */
  return (
    <div>
      {status && (
        <Alert
          variant={status.variant}
          dismissible
          onClose={() => setStatus(null)}
          className="mb-3"
        >
          {status.message}
        </Alert>
      )}

      <Row className="g-4">
        {/* ---- Upload Card ---- */}
        <Col md={6}>
          <Card className="h-100">
            <Card.Header as="h5">Upload CSV / Excel</Card.Header>
            <Card.Body>
              <div
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragging ? '#0d6efd' : '#adb5bd'}`,
                  borderRadius: 8,
                  height: 120,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  backgroundColor: isDragging ? '#e8f0fe' : '#f8f9fa',
                  transition: 'all 0.2s',
                }}
              >
                <span className="text-muted">
                  {isDragging
                    ? 'Drop file here…'
                    : 'Drag & drop a CSV or Excel file here, or click to browse'}
                </span>
              </div>

              <Form.Control
                ref={fileInputRef}
                type="file"
                accept=".csv,.xls,.xlsx"
                className="d-none"
                onChange={(e) => handleFile(e.target.files[0])}
              />
            </Card.Body>
          </Card>
        </Col>

        {/* ---- Synthetic Data Generator ---- */}
        <Col md={6}>
          <Card className="h-100">
            <Card.Header as="h5">Synthetic Data Generator</Card.Header>
            <Card.Body className="d-flex flex-column">
              <Form.Group className="mb-3">
                <Form.Label>Number of projects</Form.Label>
                <Form.Control
                  type="number"
                  min={100}
                  max={5000}
                  step={100}
                  value={projectCount}
                  onChange={(e) => setProjectCount(Number(e.target.value))}
                />
              </Form.Group>
              <Button variant="primary" className="mt-auto" onClick={handleGenerate}>
                Generate Fresh Data
              </Button>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* ---- Data Dictionary ---- */}
      <Card className="mt-4">
        <Card.Header as="h5">Data Dictionary – Required Columns</Card.Header>
        <Card.Body className="p-0">
          <table className="table table-striped mb-0">
            <thead>
              <tr>
                <th>Column</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>Project_ID</code></td>
                <td>Unique string identifier</td>
              </tr>
              <tr>
                <td><code>Therapeutic_Area</code></td>
                <td>Categorical string (e.g. Oncology, Immunology)</td>
              </tr>
              <tr>
                <td><code>Region</code></td>
                <td>Categorical string (e.g. North America, Europe)</td>
              </tr>
              <tr>
                <td><code>Stage</code></td>
                <td>Must be one of: Pre-clinical, Phase I, Phase II, Phase III</td>
              </tr>
              <tr>
                <td><code>Quarter</code></td>
                <td>Format as Q1–Q4 2026</td>
              </tr>
              <tr>
                <td><code>Required_FTEs</code></td>
                <td>Numeric – required full-time equivalents</td>
              </tr>
              <tr>
                <td><code>Allocated_FTEs</code></td>
                <td>Numeric – allocated full-time equivalents</td>
              </tr>
              <tr>
                <td><code>Budget_USD_k</code></td>
                <td>Numeric – base budget in thousands of USD</td>
              </tr>
            </tbody>
          </table>
        </Card.Body>
      </Card>
    </div>
  );
}
