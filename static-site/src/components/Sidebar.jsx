import React, { useMemo } from 'react';
import { Card, Form, Badge } from 'react-bootstrap';

export default function Sidebar({
  data,
  selectedRegions,
  setSelectedRegions,
  selectedTAs,
  setSelectedTAs,
  dataStatus,
  dataStatusVariant,
}) {
  const regions = useMemo(() => {
    if (!data || data.length === 0) return [];
    return [...new Set(data.map((d) => d.Region).filter(Boolean))].sort();
  }, [data]);

  const tas = useMemo(() => {
    if (!data || data.length === 0) return [];
    return [...new Set(data.map((d) => d.Therapeutic_Area).filter(Boolean))].sort();
  }, [data]);

  const handleRegionToggle = (region) => {
    setSelectedRegions((prev) =>
      prev.includes(region)
        ? prev.filter((r) => r !== region)
        : [...prev, region]
    );
  };

  const handleTAToggle = (ta) => {
    setSelectedTAs((prev) =>
      prev.includes(ta)
        ? prev.filter((t) => t !== ta)
        : [...prev, ta]
    );
  };

  return (
    <Card className="shadow-sm h-100">
      <Card.Header className="fw-bold bg-primary text-white">
        🔍 Global Filters
      </Card.Header>

      <Card.Body style={{ overflowY: 'auto' }}>
        {/* Region filter */}
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold mb-2">Region</Form.Label>
          {regions.length === 0 ? (
            <p className="text-muted small mb-0">No regions available</p>
          ) : (
            regions.map((region) => (
              <Form.Check
                key={region}
                type="checkbox"
                id={`region-${region}`}
                label={region}
                checked={selectedRegions.includes(region)}
                onChange={() => handleRegionToggle(region)}
                className="mb-1"
              />
            ))
          )}
        </Form.Group>

        {/* Therapeutic Area filter */}
        <Form.Group className="mb-3">
          <Form.Label className="fw-semibold mb-2">Therapeutic Area</Form.Label>
          {tas.length === 0 ? (
            <p className="text-muted small mb-0">No therapeutic areas available</p>
          ) : (
            tas.map((ta) => (
              <Form.Check
                key={ta}
                type="checkbox"
                id={`ta-${ta}`}
                label={ta}
                checked={selectedTAs.includes(ta)}
                onChange={() => handleTAToggle(ta)}
                className="mb-1"
              />
            ))
          )}
        </Form.Group>
      </Card.Body>

      <Card.Footer className="text-center">
        <Badge bg={dataStatusVariant || 'secondary'} className="px-3 py-2">
          {dataStatus || 'No Data'}
        </Badge>
      </Card.Footer>
    </Card>
  );
}
