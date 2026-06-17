import React from 'react';
import { Navbar as BSNavbar, Container, Button } from 'react-bootstrap';

export default function Navbar({ onOpenHelp }) {
  return (
    <BSNavbar bg="primary" variant="dark" expand="lg" className="mb-4 shadow-sm">
      <Container fluid>
        <BSNavbar.Brand href="#" className="fw-bold">
          R&amp;D Capacity Management &amp; Corporate Finance
        </BSNavbar.Brand>
        <div className="d-flex gap-2">
          <Button
            variant="dark"
            className="fw-bold shadow-sm"
            href="https://github.com/namuundelger-nar/sanofi-opcm-dashboard"
            target="_blank"
          >
            🐙 View on GitHub
          </Button>
          <Button
            variant="info"
            className="fw-bold shadow-sm"
            onClick={onOpenHelp}
          >
            Help &amp; Documentation (Advisor)
          </Button>
        </div>
      </Container>
    </BSNavbar>
  );
}
